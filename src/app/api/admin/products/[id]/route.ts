import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { designs, orderItems, products } from "@/db/schema";
import { backupCatalog } from "@/lib/catalogBackup";
import { deleteRows } from "@/db";
import { productInputSchema, requireAdmin, toProductRow, validationError } from "@/lib/productAdmin";

export const dynamic = "force-dynamic";

function parseId(raw: string) {
  const id = Number.parseInt(raw, 10);
  return Number.isNaN(id) ? null : id;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Невалиден ID" }, { status: 400 });

  const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!product) return NextResponse.json({ error: "Продуктот не постои" }, { status: 404 });
  return NextResponse.json({ product });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Невалиден ID" }, { status: 400 });

  const parsed = productInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error);

  const [clash] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.slug, parsed.data.slug), ne(products.id, id)))
    .limit(1);
  if (clash) {
    return NextResponse.json({ error: "Веќе постои продукт со оваа URL адреса", field: "slug" }, { status: 409 });
  }

  await db.update(products).set(toProductRow(parsed.data)).where(eq(products.id, id));
  const [updated] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!updated) return NextResponse.json({ error: "Продуктот не постои" }, { status: 404 });
  await backupCatalog();
  await backupDatabase("product-change");
  return NextResponse.json({ product: updated });
}

/** Quick toggles from the list (active / featured) without resending the whole form. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Невалиден ID" }, { status: 400 });

  const body = (await req.json().catch(() => ({}))) as { active?: unknown; featured?: unknown };
  const patch: { active?: boolean; featured?: boolean; updatedAt: Date } = { updatedAt: new Date() };
  if (typeof body.active === "boolean") patch.active = body.active;
  if (typeof body.featured === "boolean") patch.featured = body.featured;

  await db.update(products).set(patch).where(eq(products.id, id));
  const [updated] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!updated) return NextResponse.json({ error: "Продуктот не постои" }, { status: 404 });
  await backupCatalog();
  await backupDatabase("product-change");
  return NextResponse.json({ product: updated });
}

/**
 * Hard delete. Past orders keep their own snapshot (product name + price), so
 * references are unlinked instead of blocking the delete.
 */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdmin();
  if (denied) return denied;
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Невалиден ID" }, { status: 400 });

  // Sequential unlink + delete (works identically on PG and MySQL; no RETURNING needed).
  const [countRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(orderItems)
    .where(eq(orderItems.productId, id));
  const count = Number(countRow?.count ?? 0);
  await db.update(orderItems).set({ productId: null }).where(eq(orderItems.productId, id));
  await db.update(designs).set({ productId: null }).where(eq(designs.productId, id));
  const deleted = await deleteRows(products, eq(products.id, id)) > 0;
  const result = { deleted, unlinkedOrders: count };

  if (!result.deleted) return NextResponse.json({ error: "Продуктот не постои" }, { status: 404 });
  await backupCatalog();
  await backupDatabase("product-change");
  return NextResponse.json({ ok: true, unlinkedOrders: result.unlinkedOrders });
}
