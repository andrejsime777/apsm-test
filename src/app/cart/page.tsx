"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart, type CartItem } from "@/components/cart/CartContext";
import DesignThumbBoundary from "@/components/cart/DesignThumbBoundary";
import { useI18n } from "@/i18n/I18nContext";
import Icon from "@/components/Icon";

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice } = useCart();
  const { t, formatPrice } = useI18n();

  // Current product images — never trust the picture stored when the item was added.
  const [images, setImages] = useState<Record<number, string>>({});
  useEffect(() => {
    fetch("/api/products", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((d: { products: Array<{ id: number; images: string[] }> }) =>
        setImages(Object.fromEntries(d.products.filter((p) => p.images[0]).map((p) => [p.id, p.images[0]]))),
      )
      .catch(() => {});
  }, []);

  return (
    <main className="section">
      <div className="container-app">
        <h1 className="font-extrabold text-3xl mb-8 text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
          {t("cart_title")}
        </h1>

        {items.length === 0 ? (
          <div className="card-surface p-12 text-center max-w-xl mx-auto">
            <p className="text-[var(--ink-soft)] mb-6">{t("cart_empty")}</p>
            <Link href="/products" className="btn btn-primary">
              {t("cart_browse_btn")}
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1.4fr_0.6fr] gap-10 items-start">
            <div className="flex flex-col gap-4">
              {items.map((item) => (
                <div key={item.key} className="card-surface p-4 flex gap-4 items-center">
                  <CartThumb item={item} productImage={images[item.productId]} />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold truncate text-[var(--ink)]">{item.name}</p>
                    {item.design && (
                      <p className="text-xs text-[var(--ink-soft)] mt-1">
                        {t("cart_custom_design")} · {item.design.fields.fullName || "без име"}
                      </p>
                    )}
                    <p className="text-sm text-[var(--ink-soft)] mt-1">{formatPrice(item.price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className="w-8 h-8 rounded-full border flex items-center justify-center text-[var(--ink)]"
                      style={{ borderColor: "var(--line)" }}
                      onClick={() => updateQuantity(item.key, item.quantity - 1)}
                      aria-label="Decrease quantity"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-semibold text-[var(--ink)]">{item.quantity}</span>
                    <button
                      className="w-8 h-8 rounded-full border flex items-center justify-center text-[var(--ink)]"
                      style={{ borderColor: "var(--line)" }}
                      onClick={() => updateQuantity(item.key, item.quantity + 1)}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => removeItem(item.key)}
                    className="p-2 text-[var(--ink-soft)] hover:text-red-600 transition-colors"
                    aria-label="Remove item"
                  >
                    <Icon name="close" size={18} />
                  </button>
                </div>
              ))}
            </div>

            <div className="card-surface p-6 lg:sticky lg:top-24">
              <h2 className="font-bold text-lg mb-4 text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
                {t("cart_summary")}
              </h2>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-[var(--ink-soft)]">{t("cart_items_count")}</span>
                <span className="text-[var(--ink)] font-semibold">{items.reduce((s, i) => s + i.quantity, 0)}</span>
              </div>
              <div className="flex justify-between text-sm mb-4">
                <span className="text-[var(--ink-soft)]">{t("cart_shipping")}</span>
                <span className="text-[var(--ink)] font-semibold">{t("cart_shipping_ondelivery")}</span>
              </div>
              <div className="flex justify-between font-extrabold text-lg border-t pt-4 mb-6" style={{ borderColor: "var(--line)" }}>
                <span className="text-[var(--ink)]">{t("cart_total")}</span>
                <span className="text-[var(--ink)]">{formatPrice(totalPrice)}</span>
              </div>
              <Link href="/checkout" className="btn btn-primary btn-block">
                {t("cart_proceed_btn")} <Icon name="arrow" size={16} />
              </Link>
              <p className="text-xs text-[var(--ink-lightest)] mt-4 text-center">
                {t("cart_cash_notice")}
              </p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function CartThumb({ item, productImage }: { item: CartItem; productImage?: string }) {
  if (item.design) {
    // Live preview of what the customer designed.
    return (
      <div className="shrink-0 flex items-center justify-center rounded-xl bg-[var(--chip-bg)] dark:bg-[#1f2228]" style={{ width: 88, height: 88, padding: 6 }}>
        <DesignThumbBoundary item={item} />
      </div>
    );
  }
  const src = productImage || item.image;
  return (
    <div className="relative rounded-xl overflow-hidden bg-[var(--chip-bg)] dark:bg-[#1f2228] shrink-0" style={{ width: 88, height: 88 }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={item.name} className="w-full h-full object-cover" />
      ) : null}
    </div>
  );
}
