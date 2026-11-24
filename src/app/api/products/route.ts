import { NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { asc, eq } from "drizzle-orm";

export async function GET() {
  const rows = await db.select().from(products).where(eq(products.active, true)).orderBy(asc(products.sortOrder));
  return NextResponse.json({ products: rows });
}
