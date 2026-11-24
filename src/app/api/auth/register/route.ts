import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { insertRow } from "@/db";
import { users, consents } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2, "Внесете име"),
  email: z.string().email("Невалидна е-маил адреса"),
  password: z.string().min(6, "Лозинката мора да има минимум 6 карактери"),
  phone: z.string().optional(),
  consentTerms: z.boolean().refine((v) => v, "Мора да се согласите со политиката за приватност"),
  consentMarketing: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Невалидни податоци" },
      { status: 400 },
    );
  }
  const { name, email, password, phone, consentMarketing } = parsed.data;

  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) {
    return NextResponse.json({ error: "Веќе постои корисник со оваа е-маил адреса" }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  const user = await insertRow(users, { name, email, passwordHash, phone: phone || null, role: "user" });

  await db.insert(consents).values({
    userId: user.id,
    email: user.email,
    channel: "registration",
    accepted: true,
    marketing: consentMarketing,
    analytics: false,
  });

  await backupDatabase("register");

  await setSessionCookie({ userId: user.id, email: user.email, name: user.name, role: user.role });

  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}
