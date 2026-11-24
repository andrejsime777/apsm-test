import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { consents } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({
  channel: z.enum(["registration", "contact", "checkout", "cookie", "account"]),
  accepted: z.boolean().default(true),
  analytics: z.boolean().default(false),
  marketing: z.boolean().default(false),
  email: z.string().email().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Невалидни податоци" }, { status: 400 });
  }
  const session = await getSession();
  const email = parsed.data.email || session?.email || "anonymous";

  await db.insert(consents).values({
    userId: session?.userId ?? null,
    email,
    channel: parsed.data.channel,
    accepted: parsed.data.accepted,
    analytics: parsed.data.analytics,
    marketing: parsed.data.marketing,
  });

  await backupDatabase("consent");

  return NextResponse.json({ ok: true });
}
