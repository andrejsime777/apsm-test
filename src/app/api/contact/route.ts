import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { contactMessages, consents } from "@/db/schema";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2, "Внесете име"),
  email: z.string().email("Невалидна е-маил адреса"),
  phone: z.string().optional(),
  subject: z.string().optional(),
  message: z.string().min(5, "Пораката е премногу кратка"),
  marketing: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Невалидни податоци" }, { status: 400 });
  }
  const { marketing, ...msg } = parsed.data;
  await db.insert(contactMessages).values(msg);
  await db.insert(consents).values({
    userId: null,
    email: msg.email,
    channel: "contact",
    accepted: true,
    marketing,
    analytics: false,
  });
  await backupDatabase("contact");

  return NextResponse.json({ ok: true });
}
