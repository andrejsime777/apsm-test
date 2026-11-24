import { eq } from "drizzle-orm";
import { updateRows } from "@/db";
import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { z } from "zod";

const allowed = ["pending", "processing", "shipped", "delivered", "cancelled"] as const;
const schema = z.object({ status: z.enum(allowed) });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Потребен е администраторски пристап" }, { status: 403 });
  }
  const { id } = await params;
  const orderId = parseInt(id, 10);
  if (Number.isNaN(orderId)) return NextResponse.json({ error: "Невалидна нарачка" }, { status: 400 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Невалиден статус" }, { status: 400 });

  const affected = await updateRows(orders, { status: parsed.data.status }, eq(orders.id, orderId));
  if (affected === 0) return NextResponse.json({ error: "Нарачката не е пронајдена" }, { status: 404 });
  const [updated] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);

  await backupDatabase("order-status");

  return NextResponse.json({ order: updated });
}
