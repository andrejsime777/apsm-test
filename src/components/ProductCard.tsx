"use client";

import Image from "next/image";
import Link from "next/link";
import { useI18n } from "@/i18n/I18nContext";

export type ProductCardData = {
  slug: string;
  name: string;
  price: string | number;
  oldPrice?: string | number | null;
  images: string[];
  shortDescription?: string | null;
  badge?: string | null;
};

export default function ProductCard({ product, disableLink = false }: { product: ProductCardData; disableLink?: boolean }) {
  const { t, formatPrice } = useI18n();
  const hasSale = !!product.oldPrice && Number(product.oldPrice) > Number(product.price);
  const discount = hasSale
    ? Math.round((1 - Number(product.price) / Number(product.oldPrice)) * 100)
    : 0;

  const body = (
    <>
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--chip-bg)] dark:bg-[#1f2228]">
        <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5">
          {hasSale && (
            <span className="text-xs font-bold px-3 py-1 rounded-full text-white" style={{ background: "#c0392b" }}>
              {t("products_action_badge")} {discount > 0 ? `-${discount}%` : ""}
            </span>
          )}
          {product.badge && (
            <span className="text-xs font-bold px-3 py-1 rounded-full text-white" style={{ background: "var(--ink)" }}>
              {product.badge}
            </span>
          )}
        </div>
        {product.images[0] ? (
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-[var(--ink-lightest)]">Нема слика</div>
        )}
      </div>
      <div className="p-6 flex flex-col flex-1">
        <h3 className="font-bold text-lg text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
          {product.name || "Име на продукт"}
        </h3>
        {product.shortDescription && (
          <p className="text-sm mt-1 text-[var(--ink-soft)]">{product.shortDescription}</p>
        )}
        <div className="flex items-center gap-2 mt-3 mb-5">
          {hasSale && (
            <span className="text-sm line-through text-[var(--ink-lightest)]">{formatPrice(product.oldPrice!)}</span>
          )}
          <span className="text-lg font-extrabold" style={{ color: hasSale ? "#c0392b" : "var(--ink)" }}>
            {formatPrice(product.price || 0)}
          </span>
        </div>
        <span className="btn btn-dark mt-auto w-full text-center">{t("products_view_btn")}</span>
      </div>
    </>
  );

  if (disableLink) {
    return <div className="card-surface flex flex-col overflow-hidden group h-full">{body}</div>;
  }

  return (
    <Link href={`/products/${product.slug}`} className="card-surface flex flex-col overflow-hidden group h-full">
      {body}
    </Link>
  );
}
