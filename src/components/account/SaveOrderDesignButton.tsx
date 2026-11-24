"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "../Icon";
import { useI18n } from "@/i18n/I18nContext";

export default function SaveOrderDesignButton({
  itemId,
  initiallySaved,
  productSlug,
}: {
  itemId: number;
  initiallySaved: boolean;
  productSlug: string | null;
}) {
  const [saved, setSaved] = useState(initiallySaved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t } = useI18n();

  async function save() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/account/order-items/${itemId}/save-design`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) setSaved(true);
    else setError(data.error || "Грешка при зачувување");
  }

  return (
    <div className="flex flex-wrap items-center gap-2 mt-3">
      {saved ? (
        <span
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-full"
          style={{ background: "#e8f7ee", color: "#1e7a44" }}
        >
          <Icon name="check" size={13} /> {t("account_saved_order_design")}
        </span>
      ) : (
        <button type="button" onClick={save} disabled={busy} className="btn btn-outline" style={{ padding: "8px 16px", fontSize: "0.8rem" }}>
          <Icon name="save" size={14} /> {busy ? "..." : t("account_save_order_design")}
        </button>
      )}
      {saved && productSlug && (
        <Link href={`/designer/${productSlug}`} className="btn btn-dark" style={{ padding: "8px 16px", fontSize: "0.8rem" }}>
          <Icon name="brush" size={14} /> {t("account_order_again")}
        </Link>
      )}
      {saved && (
        <Link href="/account#designs" className="text-xs font-semibold text-[var(--primary)] underline underline-offset-2">
          {t("account_saved_designs")}
        </Link>
      )}
      {error && <p className="text-xs w-full" style={{ color: "#c0392b" }}>{error}</p>}
    </div>
  );
}
