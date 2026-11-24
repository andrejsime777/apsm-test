import { db } from "@/db";
import { clientSites } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import ProfileLayout from "@/components/site/ProfileLayout";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [site] = await db.select().from(clientSites).where(eq(clientSites.slug, slug)).limit(1);
  if (!site) return { title: "Профил | APS-M" };
  return {
    title: `${site.fullName || site.businessName} | APS-M`,
    description: site.bio || site.tagline || undefined,
  };
}

export default async function ClientSitePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [site] = await db.select().from(clientSites).where(eq(clientSites.slug, slug)).limit(1);
  if (!site || !site.published) notFound();

  return <ProfileLayout data={site} />;
}
