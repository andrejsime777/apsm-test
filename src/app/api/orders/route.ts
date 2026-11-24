import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { insertRow } from "@/db";
import { orders, orderItems, products, clientSites, consents as consentsTable } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { slugify } from "@/lib/format";

const elementSchema = z.object({
  id: z.string(),
  type: z.enum(["text", "sticker", "photo"]),
  side: z.enum(["front", "back"]),
  content: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  rotation: z.number(),
  color: z.string(),
  fontSize: z.number(),
});

const itemSchema = z.object({
  productId: z.number(),
  productName: z.string(),
  unitPrice: z.number(),
  quantity: z.number().min(1),
  design: z
    .object({
      name: z.string(),
      mode: z.enum(["info", "upload", "custom"]).default("info"),
      shape: z.string().default("card").optional(),
      frontBg: z.string(),
      backBg: z.string(),
      accentColor: z.string(),
      textColor: z.string(),
      logoUrl: z.string().nullable().optional(),
      frontImage: z.string().nullable().optional(),
      backImage: z.string().nullable().optional(),
      qrPosition: z.string().optional(),
      qrX: z.number().min(0).max(100).optional(),
      qrY: z.number().min(0).max(100).optional(),
      qrSide: z.string().default("front").optional(),
      qrSize: z.number().default(22).optional(),
      fields: z.record(z.string(), z.string()),
      elements: z.array(elementSchema).default([]),
    })
    .nullable()
    .optional(),
});

const schema = z.object({
  shippingName: z.string().min(2),
  shippingPhone: z.string().min(6),
  shippingAddress: z.string().min(4),
  shippingCity: z.string().min(2),
  notes: z.string().optional(),
  consentAccepted: z.boolean().refine((v) => v, "Потребна е согласност со политиката за приватност"),
  items: z.array(itemSchema).min(1),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не сте најавени" }, { status: 401 });
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, session.userId))
    .orderBy(desc(orders.createdAt));
  return NextResponse.json({ orders: rows });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Најавете се за да продолжите со нарачка" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Невалидни податоци" }, { status: 400 });
  }

  const { items, ...shipping } = parsed.data;

  // Prices always come from the database (admin-managed), never from the client.
  const ids = [...new Set(items.map((i) => i.productId))];
  const dbProducts = await db.select().from(products).where(inArray(products.id, ids));
  const byId = new Map<number, any>(dbProducts.map((p: any) => [p.id, p] as [number, any]));
  for (const item of items) {
    const p = byId.get(item.productId);
    if (!p || !p.active) {
      return NextResponse.json(
        { error: `Продуктот „${item.productName}“ повеќе не е достапен. Отстрани го од кошничката.` },
        { status: 409 },
      );
    }
  }
  const priced = items.map((i) => ({ ...i, unitPrice: Number(byId.get(i.productId)!.price) }));
  const total = priced.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const order = await insertRow(orders, {
      userId: session.userId,
      status: "pending",
      paymentMethod: "cash_on_delivery",
      shippingName: shipping.shippingName,
      shippingPhone: shipping.shippingPhone,
      shippingAddress: shipping.shippingAddress,
      shippingCity: shipping.shippingCity,
      notes: shipping.notes || null,
      total, // decimal mode "number"
    });

  await db.insert(consentsTable).values({
    userId: session.userId,
    email: session.email,
    channel: "checkout",
    accepted: true,
    marketing: false,
    analytics: false,
  });

  for (const item of priced) {
    await db.insert(orderItems).values({
      orderId: order.id,
      productId: item.productId,
      productName: item.productName,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      designSnapshot: item.design || null,
    });

  }

  // Ensure every customer who places an order gets a digital profile site provisioned
  // so they can immediately customize their digital profile portal.
  const [existingSite] = await db.select({ id: clientSites.id }).from(clientSites).where(eq(clientSites.userId, session.userId)).limit(1);
  if (!existingSite) {
    const slugCandidate = slugify(shipping.shippingName);
    const baseSlug = slugCandidate && slugCandidate !== "-" ? slugCandidate : `client-${session.userId}`;
    let finalSlug = baseSlug;
    let counter = 1;
    while (true) {
      const existing = await db.select().from(clientSites).where(eq(clientSites.slug, finalSlug)).limit(1);
      if (existing.length === 0) break;
      finalSlug = `${baseSlug}-${counter++}`;
    }
    await db.insert(clientSites).values({
      slug: finalSlug,
      userId: session.userId,
      orderId: order.id,
      businessName: shipping.shippingName,
      fullName: shipping.shippingName,
      phone: shipping.shippingPhone,
      tagline: "Мојот дигитален профил",
      template: "classic",
      themeColor: "#F66A2D",
      published: false,
    });
  }

  await backupDatabase("order-create");

  return NextResponse.json({ order });
}
