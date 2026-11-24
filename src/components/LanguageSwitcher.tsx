"use client";

import { useI18n } from "@/i18n/I18nContext";

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <div
      className="inline-flex items-center rounded-xl border p-0.5"
      style={{ borderColor: "var(--line)", background: "var(--card-bg)" }}
      title={t("lang_toggle_tooltip")}
      role="group"
      aria-label={t("lang_toggle_tooltip")}
    >
      <button
        type="button"
        onClick={() => setLocale("mk")}
        className={`flex items-center justify-center font-bold transition-all rounded-lg ${
          compact ? "px-2 py-1 text-xs" : "px-2.5 py-1 text-xs"
        }`}
        style={{
          background: locale === "mk" ? "var(--primary)" : "transparent",
          color: locale === "mk" ? "#ffffff" : "var(--ink-soft)",
        }}
        aria-pressed={locale === "mk"}
      >
        MK
      </button>

      <button
        type="button"
        onClick={() => setLocale("en")}
        className={`flex items-center justify-center font-bold transition-all rounded-lg ${
          compact ? "px-2 py-1 text-xs" : "px-2.5 py-1 text-xs"
        }`}
        style={{
          background: locale === "en" ? "var(--primary)" : "transparent",
          color: locale === "en" ? "#ffffff" : "var(--ink-soft)",
        }}
        aria-pressed={locale === "en"}
      >
        EN
      </button>
    </div>
  );
}
