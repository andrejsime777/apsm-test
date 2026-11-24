import { backupDatabase } from "@/lib/dbPersist";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { insertRow } from "@/db";
import { designs } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";

const elementSchema = z.object({
  id: z.string(),
  type: z.enum(["text", "sticker", "photo"]),
  side: z.enum(["front", "back"]),
  content: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  rotation: z.number(),
  color: z.string(),
  fontSize: z.number(),
});

const schema = z.object({
  productId: z.number(),
  name: z.string().min(1),
  mode: z.enum(["info", "upload", "custom"]).default("info"),
  shape: z.string().default("card"),
  frontBg: z.string(),
  backBg: z.string(),
  accentColor: z.string(),
  textColor: z.string(),
  logoUrl: z.string().nullable().optional(),
  frontImage: z.string().nullable().optional(),
  backImage: z.string().nullable().optional(),
  qrPosition: z.string().optional(),
  qrX: z.number().min(0).max(100).optional(),
  qrY: z.number().min(0).max(100).optional(),
  qrSide: z.string().default("front"),
  qrSize: z.number().default(22),
  fields: z.record(z.string(), z.string()),
  elements: z.array(elementSchema).default([]),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не сте најавени" }, { status: 401 });
  const rows = await db
    .select()
    .from(designs)
    .where(eq(designs.userId, session.userId))
    .orderBy(desc(designs.createdAt));
  return NextResponse.json({ designs: rows });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не сте најавени" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Невалидни податоци за дизајн" }, { status: 400 });
  }

  const design = await insertRow(designs, {
      userId: session.userId,
      productId: parsed.data.productId,
      name: parsed.data.name,
      mode: parsed.data.mode,
      shape: parsed.data.shape,
      frontBg: parsed.data.frontBg,
      backBg: parsed.data.backBg,
      accentColor: parsed.data.accentColor,
      textColor: parsed.data.textColor,
      logoUrl: parsed.data.logoUrl || null,
      frontImage: parsed.data.frontImage || null,
      backImage: parsed.data.backImage || null,
      qrPosition: parsed.data.qrPosition ?? "custom",
      qrX: parsed.data.qrX ?? null,
      qrY: parsed.data.qrY ?? null,
      qrSide: parsed.data.qrSide,
      qrSize: parsed.data.qrSize,
      fields: parsed.data.fields,
      elements: parsed.data.elements,
    });

  await backupDatabase("design-save");

  return NextResponse.json({ design });
}
