"use client";

import Reveal from "./Reveal";
import ProductCard, { ProductCardData } from "./ProductCard";
import { useI18n } from "@/i18n/I18nContext";

export default function ProductGrid({
  products,
  title,
  subtitle,
}: {
  products: ProductCardData[];
  title?: string;
  subtitle?: string;
}) {
  const { t } = useI18n();

  return (
    <section className="section">
      <div className="container-app">
        <Reveal className="text-center max-w-2xl mx-auto mb-14">
          <p className="eyebrow mb-3">{t("products_eyebrow")}</p>
          <h2 className="font-extrabold tracking-tight text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(1.8rem,3.4vw,2.6rem)" }}>
            {title || t("products_title")}
          </h2>
          <p className="mt-4 text-[var(--ink-soft)]">{subtitle || t("products_subtitle")}</p>
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((p, idx) => (
            <Reveal key={p.slug} delay={idx * 90}>
              <ProductCard product={p} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
