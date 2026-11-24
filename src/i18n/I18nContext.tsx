"use client";

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { translations, type Locale, type TranslationKey } from "./translations";

type I18nContextType = {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: (key: TranslationKey, replacements?: Record<string, string | number>) => string;
  formatPrice: (amount: string | number) => string;
};

const I18nContext = createContext<I18nContextType | null>(null);

const STORAGE_KEY = "apsm_lang";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("mk");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (stored === "mk" || stored === "en") {
        setLocaleState(stored);
        document.documentElement.lang = stored;
      }
    } catch {
      // ignore
    }
    setMounted(true);
  }, []);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    try {
      window.localStorage.setItem(STORAGE_KEY, newLocale);
      document.cookie = `apsm_lang=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = newLocale;
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, replacements?: Record<string, string | number>): string => {
      const dict = translations[locale] || translations.mk;
      let text = (dict[key] ?? translations.mk[key] ?? String(key)) as string;
      if (replacements) {
        for (const [k, v] of Object.entries(replacements)) {
          text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        }
      }
      return text;
    },
    [locale],
  );

  const formatPrice = useCallback(
    (value: string | number) => {
      const num = typeof value === "string" ? parseFloat(value) : value;
      if (Number.isNaN(num)) return `0.00 ${locale === "en" ? "MKD" : "ден"}`;
      const formatted = num.toLocaleString(locale === "en" ? "en-US" : "mk-MK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      return locale === "en" ? `${formatted} MKD` : `${formatted} ден`;
    },
    [locale],
  );

  const value: I18nContextType = {
    locale,
    setLocale,
    t,
    formatPrice,
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Fallback if rendered outside provider
    return {
      locale: "mk" as Locale,
      setLocale: () => {},
      t: (key: TranslationKey) => translations.mk[key] ?? String(key),
      formatPrice: (v: string | number) => `${v} ден`,
    };
  }
  return ctx;
}
