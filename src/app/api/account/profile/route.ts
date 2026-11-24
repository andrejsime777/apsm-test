import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { updateRows } from "@/db";
import { users } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { backupDatabase } from "@/lib/dbPersist";
import { eq } from "drizzle-orm";
import { z } from "zod";

export const dynamic = "force-dynamic";

const optText = (max: number) =>
  z.string().trim().max(max).nullish().transform((v) => v || null);

const schema = z.object({
  name: z.string().trim().min(2, "Внесете име и презиме").max(191),
  phone: optText(64),
  shippingName: optText(191),
  shippingPhone: optText(64),
  shippingAddress: optText(255),
  shippingCity: optText(128),
  shippingNotes: optText(1000),
});

function publicUser(u: typeof users.$inferSelect) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    shippingName: u.shippingName,
    shippingPhone: u.shippingPhone,
    shippingAddress: u.shippingAddress,
    shippingCity: u.shippingCity,
    shippingNotes: u.shippingNotes,
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не сте најавени" }, { status: 401 });
  const [me] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!me) return NextResponse.json({ error: "Корисникот не постои" }, { status: 404 });
  return NextResponse.json({ user: publicUser(me) });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не сте најавени" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Невалидни податоци", field: parsed.error.issues[0]?.path?.[0] ?? null },
      { status: 400 },
    );
  }

  const affected = await updateRows(users, parsed.data, eq(users.id, session.userId));
  if (affected === 0) return NextResponse.json({ error: "Корисникот не постои" }, { status: 404 });
  const [updated] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);

  await backupDatabase("profile-save");
  return NextResponse.json({ user: publicUser(updated) });
}
