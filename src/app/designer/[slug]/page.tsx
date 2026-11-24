import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { products } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Reveal from "@/components/Reveal";
import CardDesigner from "@/components/designer/CardDesigner";

export const dynamic = "force-dynamic";

export default async function DesignerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product] = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  const session = await getSession();
  if (!product || product.designer === "none" || (!product.active && session?.role !== "admin")) notFound();

  return (
    <main className="section pt-12">
      <div className="container-app">
        <Reveal className="mb-10 text-center max-w-2xl mx-auto">
          <p className="eyebrow mb-3">Онлајн дизајнер / Online Studio</p>
          <h1 className="font-extrabold tracking-tight text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(1.8rem,3.4vw,2.4rem)" }}>
            Персонализирај {product.name}
          </h1>
          <p className="mt-3 text-[var(--ink-soft)]">
            {product.designer === "sticker"
              ? "Избери форма на стикерот, бои и додади текст, стикери и слики. Промените се прикажуваат во живо."
              : product.designer === "stand"
                ? "Дизајнирај го предниот панел на твојот table stand со текст, слики и QR код."
                : "Избери бои, прикачи лого и внеси ги твоите информации. Промените се прикажуваат во живо."}
          </p>
        </Reveal>
        <CardDesigner
          product={{ id: product.id, slug: product.slug, name: product.name, price: product.price, type: product.type, designer: product.designer, image: product.images[0] ?? null }}
        />
      </div>
    </main>
  );
}
