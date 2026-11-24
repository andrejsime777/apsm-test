import { backupDatabase } from "@/lib/dbPersist";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { insertRow } from "@/db";
import { designs, orderItems, orders } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { normalizeQr } from "@/components/designer/qr";

export const dynamic = "force-dynamic";

type Snapshot = {
  name?: string;
  mode?: string;
  shape?: string;
  frontBg?: string;
  backBg?: string;
  accentColor?: string;
  textColor?: string;
  logoUrl?: string | null;
  frontImage?: string | null;
  backImage?: string | null;
  qrX?: number | null;
  qrY?: number | null;
  qrSize?: number | null;
  qrSide?: string | null;
  qrPosition?: string | null;
  fields?: Record<string, string>;
  elements?: unknown[];
};

/**
 * Copies the design from one of the customer's OWN ordered items into their
 * saved designs, so it can be re-used for a new order. Idempotent: an item
 * already saved is not duplicated.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Најави се за да зачуваш дизајн" }, { status: 401 });

  const itemId = Number.parseInt((await params).id, 10);
  if (Number.isNaN(itemId)) return NextResponse.json({ error: "Невалидна ставка" }, { status: 400 });

  const [row] = await db
    .select({ item: orderItems, order: orders })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(eq(orderItems.id, itemId), eq(orders.userId, session.userId)))
    .limit(1);

  if (!row) return NextResponse.json({ error: "Ставката не е пронајдена" }, { status: 404 });
  if (!row.item.designSnapshot) return NextResponse.json({ error: "Оваа ставка нема дизајн" }, { status: 400 });

  // Already saved from this item? Return the existing one.
  if (row.item.designId) {
    const [existing] = await db
      .select({ id: designs.id })
      .from(designs)
      .where(and(eq(designs.id, row.item.designId), eq(designs.userId, session.userId)))
      .limit(1);
    if (existing) return NextResponse.json({ design: existing, alreadySaved: true });
  }

  const s = row.item.designSnapshot as Snapshot;
  const shape = s.shape || "card";
  const qr = normalizeQr(s, shape);
  const mode = s.mode === "upload" || s.mode === "custom" ? s.mode : "info";

  const saved = await insertRow(designs, {
      userId: session.userId,
      productId: row.item.productId, // null if the product was deleted — design still usable
      name: `${s.name || row.item.productName} · нарачка #${row.order.id}`.slice(0, 191),
      mode,
      shape,
      frontBg: s.frontBg || "#0b0f19",
      backBg: s.backBg || "#0b0f19",
      accentColor: s.accentColor || "#F66A2D",
      textColor: s.textColor || "#ffffff",
      logoUrl: s.logoUrl ?? null,
      frontImage: s.frontImage ?? null,
      backImage: s.backImage ?? null,
      qrPosition: "custom",
      qrX: qr.qrX,
      qrY: qr.qrY,
      qrSize: qr.qrSize,
      qrSide: qr.qrSide,
      fields: s.fields ?? {},
      elements: (s.elements ?? []) as typeof designs.$inferInsert.elements,
    });

  await db.update(orderItems).set({ designId: saved.id }).where(eq(orderItems.id, itemId));

  await backupDatabase("order-design-save");

  return NextResponse.json({ design: saved, alreadySaved: false }, { status: 201 });
}
