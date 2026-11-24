import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { insertRow } from "@/db";
import { consents, users } from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { requireAdmin } from "@/lib/productAdmin";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2, "Името мора да има барем 2 знаци").max(191),
  email: z.string().trim().toLowerCase().email("Невалидна е-маил адреса").max(191),
  phone: z.string().trim().max(64).nullish().transform((v) => v || null),
  role: z.enum(["user", "admin"], { message: "Невалиден тип на корисник" }),
  password: z.string().min(6, "Лозинката мора да има барем 6 знаци").max(200),
});

export async function POST(req: NextRequest) {
  const { denied } = await requireAdmin();
  if (denied) return denied;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue?.message || "Невалидни податоци", field: issue?.path?.[0] ?? null }, { status: 400 });
  }

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, parsed.data.email)).limit(1);
  if (existing.length) return NextResponse.json({ error: "Веќе постои корисник со оваа е-маил адреса", field: "email" }, { status: 409 });

  const created = await insertRow(users, {
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    role: parsed.data.role,
    passwordHash: await hashPassword(parsed.data.password),
  });

  await db.insert(consents).values({
    userId: created.id,
    email: created.email,
    channel: "account",
    accepted: true,
    analytics: false,
    marketing: false,
  });

  await backupDatabase("admin-user-create");

  return NextResponse.json({ user: created }, { status: 201 });
}
