import { NextResponse } from "next/server";
import { db } from "@/db";
import { clientSites } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [site] = await db.select().from(clientSites).where(eq(clientSites.slug, slug)).limit(1);
  if (!site || !site.published) {
    return NextResponse.json({ error: "Сајтот не е пронајден" }, { status: 404 });
  }
  return NextResponse.json({ site });
}
