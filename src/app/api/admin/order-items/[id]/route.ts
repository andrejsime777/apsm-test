import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orderItems } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  qrX: z.number().min(0).max(100).optional(),
  qrY: z.number().min(0).max(100).optional(),
  qrSide: z.enum(["front", "back", "both", "none"]).optional(),
  qrSize: z.number().min(5).max(60).optional(),
});

/** Admin can adjust QR placement/size on a customer's finished design. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Потребен е администраторски пристап" }, { status: 403 });
  }
  const { id } = await params;
  const itemId = parseInt(id, 10);
  if (Number.isNaN(itemId)) return NextResponse.json({ error: "Невалидна ставка" }, { status: 400 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Невалидни податоци" }, { status: 400 });

  const [item] = await db.select().from(orderItems).where(eq(orderItems.id, itemId)).limit(1);
  if (!item) return NextResponse.json({ error: "Ставката не е пронајдена" }, { status: 404 });
  if (!item.designSnapshot) {
    return NextResponse.json({ error: "Оваа ставка нема дизајн" }, { status: 400 });
  }

  const updatedSnapshot = { ...(item.designSnapshot as Record<string, unknown>), ...parsed.data };
  await db
    .update(orderItems)
    .set({ designSnapshot: updatedSnapshot })
    .where(eq(orderItems.id, itemId));
  const [updated] = await db.select().from(orderItems).where(eq(orderItems.id, itemId)).limit(1);

  await backupDatabase("order-qr");

  return NextResponse.json({ item: updated });
}
