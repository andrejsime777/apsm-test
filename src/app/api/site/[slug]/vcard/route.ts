import { NextResponse } from "next/server";
import { db } from "@/db";
import { clientSites } from "@/db/schema";
import { eq } from "drizzle-orm";

function esc(v: string) {
  return v.replace(/([,;\\])/g, "\\$1");
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [site] = await db.select().from(clientSites).where(eq(clientSites.slug, slug)).limit(1);
  if (!site || !site.published) {
    return NextResponse.json({ error: "Сајтот не е пронајден" }, { status: 404 });
  }

  const display = site.fullName || site.businessName;
  const parts = display.trim().split(/\s+/);
  const last = parts.length > 1 ? parts.pop()! : "";
  const first = parts.join(" ");

  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(last)};${esc(first)};;;`,
    `FN:${esc(display)}`,
  ];
  if (site.companyName) lines.push(`ORG:${esc(site.companyName)}`);
  if (site.jobTitle) lines.push(`TITLE:${esc(site.jobTitle)}`);
  if (site.phone) lines.push(`TEL;TYPE=CELL:${esc(site.phone)}`);
  if (site.email) lines.push(`EMAIL;TYPE=INTERNET:${esc(site.email)}`);
  if (site.website) {
    const url = site.website.startsWith("http") ? site.website : `https://${site.website}`;
    lines.push(`URL:${esc(url)}`);
  }
  if (site.bio) lines.push(`NOTE:${esc(site.bio)}`);
  for (const [label, value] of [
    ["Instagram", site.instagram],
    ["Facebook", site.facebook],
    ["TikTok", site.tiktok],
    ["LinkedIn", site.linkedin],
  ] as const) {
    if (value) lines.push(`X-SOCIALPROFILE;TYPE=${label}:${esc(value)}`);
  }
  lines.push("END:VCARD");

  return new NextResponse(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}.vcf"`,
    },
  });
}
