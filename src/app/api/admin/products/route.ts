import { asc, eq } from "drizzle-orm";
import { insertRow } from "@/db";
import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { backupCatalog } from "@/lib/catalogBackup";
import { productInputSchema, requireAdmin, toProductRow, validationError } from "@/lib/productAdmin";

export const dynamic = "force-dynamic";

export async function GET() {
  const { denied } = await requireAdmin();
  if (denied) return denied;
  const rows = await db.select().from(products).orderBy(asc(products.sortOrder), asc(products.id));
  return NextResponse.json({ products: rows });
}

export async function POST(req: NextRequest) {
  const { denied } = await requireAdmin();
  if (denied) return denied;

  const parsed = productInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error);

  const [clash] = await db.select({ id: products.id }).from(products).where(eq(products.slug, parsed.data.slug)).limit(1);
  if (clash) {
    return NextResponse.json({ error: "Веќе постои продукт со оваа URL адреса", field: "slug" }, { status: 409 });
  }

  const created = await insertRow(products, toProductRow(parsed.data));
  await backupCatalog();
  await backupDatabase("product-create");
  return NextResponse.json({ product: created }, { status: 201 });
}
