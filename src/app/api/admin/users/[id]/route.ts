import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { clientSites, consents, designs, orderItems, orders, users } from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { requireAdmin } from "@/lib/productAdmin";

export const dynamic = "force-dynamic";

const ROLES = ["user", "admin"] as const;

const schema = z.object({
  name: z.string().trim().min(2, "Името мора да има барем 2 знаци").max(191),
  email: z.string().trim().toLowerCase().email("Невалидна е-маил адреса").max(191),
  phone: z.string().trim().max(64).nullish().transform((v) => v || null),
  role: z.enum(ROLES, { message: "Невалиден тип на корисник" }),
  // optional: set a new password for the user
  password: z
    .string()
    .nullish()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || v.length >= 6, "Лозинката мора да има барем 6 знаци"),
});

function parseId(raw: string) {
  const id = Number.parseInt(raw, 10);
  return Number.isNaN(id) ? null : id;
}

async function adminCount() {
  const [row] = await db.select({ n: sql<number>`count(*)` }).from(users).where(eq(users.role, "admin"));
  return Number(row?.n ?? 0);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, denied } = await requireAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Невалиден ID" }, { status: 400 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue?.message || "Невалидни податоци", field: issue?.path?.[0] ?? null }, { status: 400 });
  }
  const data = parsed.data;

  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!target) return NextResponse.json({ error: "Корисникот не постои" }, { status: 404 });

  // Guard rails around admin access
  if (target.role === "admin" && data.role !== "admin") {
    if (target.id === session!.userId) {
      return NextResponse.json({ error: "Не можеш да си го одземеш сопствениот админ пристап", field: "role" }, { status: 400 });
    }
    if ((await adminCount()) <= 1) {
      return NextResponse.json({ error: "Мора да остане барем еден администратор", field: "role" }, { status: 400 });
    }
  }

  const [clash] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, data.email), ne(users.id, id)))
    .limit(1);
  if (clash) return NextResponse.json({ error: "Веќе постои корисник со оваа е-маил адреса", field: "email" }, { status: 409 });

  await db
    .update(users)
    .set({
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role,
      ...(data.password ? { passwordHash: await hashPassword(data.password) } : {}),
    })
    .where(eq(users.id, id));
  const [updated] = await db
    .select({ id: users.id, name: users.name, email: users.email, phone: users.phone, role: users.role, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  await backupDatabase("admin-user-update");

  return NextResponse.json({
    user: updated,
    // the edited account's open session keeps its old name/role until it logs in again
    note: target.role !== data.role ? "Промената на улогата важи од следната најава на корисникот." : null,
  });
}

/**
 * Deletes an account and its personal data (GDPR erasure). Orders are kept for
 * accounting but become anonymous — unless there are none, then nothing remains.
 */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, denied } = await requireAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Невалиден ID" }, { status: 400 });
  if (id === session!.userId) return NextResponse.json({ error: "Не можеш да ја избришеш сопствената сметка" }, { status: 400 });

  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!target) return NextResponse.json({ error: "Корисникот не постои" }, { status: 404 });
  if (target.role === "admin" && (await adminCount()) <= 1) {
    return NextResponse.json({ error: "Мора да остане барем еден администратор" }, { status: 400 });
  }

  const [ocRow] = await db.select({ n: sql<number>`count(*)` }).from(orders).where(eq(orders.userId, id));
  const orderCount = Number(ocRow?.n ?? 0);
  if (orderCount > 0) {
    return NextResponse.json(
      { error: `Корисникот има ${orderCount} нарачки. Сметките со нарачки не се бришат - смени ја улогата или контактирај го корисникот.` },
      { status: 409 },
    );
  }

  await db.transaction(async (tx) => {
    const own = await tx.select({ id: designs.id }).from(designs).where(eq(designs.userId, id));
    for (const d of own) await tx.update(orderItems).set({ designId: null }).where(eq(orderItems.designId, d.id));
    await tx.delete(designs).where(eq(designs.userId, id));
    await tx.delete(clientSites).where(eq(clientSites.userId, id));
    await tx.delete(consents).where(eq(consents.userId, id));
    await tx.delete(users).where(eq(users.id, id));
  });

  await backupDatabase("admin-user-delete");

  return NextResponse.json({ ok: true });
}
