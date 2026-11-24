import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ user: null });
  const [me] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  return NextResponse.json({
    user: {
      id: session.userId,
      name: me?.name ?? session.name,
      email: session.email,
      role: me?.role ?? session.role,
      phone: me?.phone ?? null,
      shippingName: me?.shippingName ?? null,
      shippingPhone: me?.shippingPhone ?? null,
      shippingCity: me?.shippingCity ?? null,
      shippingAddress: me?.shippingAddress ?? null,
      shippingNotes: me?.shippingNotes ?? null,
    },
  });
}
