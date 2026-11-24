import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { clientSites } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { z } from "zod";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не сте најавени" }, { status: 401 });
  const [site] = await db.select().from(clientSites).where(eq(clientSites.userId, session.userId)).limit(1);
  return NextResponse.json({ site: site || null });
}

// DB returns null for empty columns, so every optional field must accept null
// too — otherwise valid saves were rejected with "Невалидни податоци".
const optText = z.string().nullish().transform((v) => v ?? "");

const schema = z.object({
  businessName: z.string().min(2, "Внесете име на бизнис (мин. 2 знаци)"),
  tagline: optText,
  logoUrl: z.string().nullish(),
  bio: optText,
  fullName: optText,
  jobTitle: optText,
  companyName: optText,
  phone: optText,
  email: optText,
  website: optText,
  instagram: optText,
  facebook: optText,
  tiktok: optText,
  linkedin: optText,
  whatsapp: optText,
  viber: optText,
  themeColor: optText,
  template: z.enum(["classic", "gradient", "dark", "minimal", "bold"]).nullish(),
  published: z.boolean().nullish(),
});

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не сте најавени" }, { status: 401 });

  const [existing] = await db.select().from(clientSites).where(eq(clientSites.userId, session.userId)).limit(1);
  if (!existing) {
    return NextResponse.json(
      { error: "Немате нарачано APS Профил Сајт. Нарачајте го производот прво." },
      { status: 404 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Невалидни податоци" },
      { status: 400 },
    );
  }

  const data = parsed.data;
  await db
    .update(clientSites)
    .set({
      ...data,
      logoUrl: data.logoUrl ?? null,
      template: data.template ?? "classic",
      published: data.published ?? false,
      themeColor: data.themeColor || "#F66A2D",
      updatedAt: new Date(),
    })
    .where(eq(clientSites.id, existing.id));
  const [updated] = await db.select().from(clientSites).where(eq(clientSites.id, existing.id)).limit(1);

  await backupDatabase("site-save");

  return NextResponse.json({ site: updated });
}
