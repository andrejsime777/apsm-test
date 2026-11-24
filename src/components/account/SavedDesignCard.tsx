"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "../Icon";
import OrderDesignPreview, { type OrderDesignSnapshot } from "./OrderDesignPreview";
import { useI18n } from "@/i18n/I18nContext";

type Props = {
  design: OrderDesignSnapshot & { id: number; createdAt: string | Date };
  productSlug: string;
};

export default function SavedDesignCard({ design, productSlug }: Props) {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="card-surface p-5 w-full text-left"
      >
        <div className="flex items-center justify-between mb-2">
          <p className="font-bold text-[var(--ink)]">{design.name}</p>
          <span className="text-xs text-[var(--ink-soft)]">
            {new Date(design.createdAt).toLocaleDateString("mk-MK")}
          </span>
        </div>
        <OrderDesignPreview snapshot={design} />
        <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold" style={{ color: "var(--primary)" }}>
          {t("products_view_btn")} <Icon name="arrow" size={12} />
        </span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          style={{ background: "rgba(39,40,41,0.6)", backdropFilter: "blur(2px)" }}
          onClick={() => setOpen(false)}
        >
          <div
            className="rounded-3xl w-full max-w-xl max-h-[90vh] overflow-auto p-7 shadow-2xl border"
            style={{ background: "var(--card-bg)", borderColor: "var(--line)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-5">
              <div>
                <p className="eyebrow mb-1">{t("account_saved_designs")}</p>
                <h3 className="font-extrabold text-xl text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
                  {design.name}
                </h3>
              </div>
              <button onClick={() => setOpen(false)} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5" aria-label="Close">
                <Icon name="close" size={20} />
              </button>
            </div>

            <OrderDesignPreview snapshot={design} />

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <Link href={`/designer/${productSlug}`} className="btn btn-primary sm:flex-1">
                <Icon name="check" size={16} /> {t("account_order_again")}
              </Link>
              <button className="btn btn-outline" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
