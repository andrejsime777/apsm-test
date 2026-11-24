import { db } from "@/db";
import { products } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import Reveal from "@/components/Reveal";
import ProductCard from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Продукти | APS-M",
};

export default async function ProductsPage() {
  const list = await db.select().from(products).where(eq(products.active, true)).orderBy(asc(products.sortOrder));

  return (
    <main>
      <section className="section pt-16 pb-10" style={{ background: "linear-gradient(180deg, var(--cream) 0%, var(--bg-soft) 100%)" }}>
        <div className="container-app text-center">
          <Reveal>
            <p className="eyebrow mb-3">Е-Shop</p>
            <h1 className="font-extrabold tracking-tight text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(2rem,4vw,3rem)" }}>
              Нашите продукти
            </h1>
            <p className="mt-4 text-[var(--ink-soft)] max-w-2xl mx-auto">
              Пластични и метални SMART картички, стикери, table stand и персонализирани сајтови -
              изберете, дизајнирајте и нарачајте со плаќање при достава.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section pt-0">
        <div className="container-app">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {list.map((p, idx) => (
              <Reveal key={p.slug} delay={idx * 80}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
