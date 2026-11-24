import { db } from "@/db";
import { products } from "@/db/schema";
import { and, asc, eq } from "drizzle-orm";
import Hero from "@/components/Hero";
import FeatureIntro from "@/components/FeatureIntro";
import Partners from "@/components/Partners";
import ProductGrid from "@/components/ProductGrid";
import WhyAps from "@/components/WhyAps";
import OrderProcess from "@/components/OrderProcess";
import CTASection from "@/components/CTASection";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const list = await db
    .select()
    .from(products)
    .where(and(eq(products.active, true), eq(products.featured, true)))
    .orderBy(asc(products.sortOrder));

  return (
    <main>
      <Hero />
      <FeatureIntro />
      <Partners />
      <ProductGrid products={list} />
      <WhyAps />
      <OrderProcess />
      <CTASection />
    </main>
  );
}
