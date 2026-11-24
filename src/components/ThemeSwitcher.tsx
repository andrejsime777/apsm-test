"use client";

import { useTheme } from "@/theme/ThemeContext";
import { useI18n } from "@/i18n/I18nContext";
import Icon from "./Icon";
import { useState, useRef, useEffect } from "react";

export default function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={t("theme_tooltip")}
        aria-label={t("theme_tooltip")}
        className="flex items-center justify-center p-2 rounded-xl border transition-colors hover:bg-black/5 dark:hover:bg-white/5"
        style={{ borderColor: "var(--line)", color: "var(--ink)", width: compact ? 36 : 40, height: compact ? 36 : 40 }}
      >
        {theme === "auto" ? (
          <AutoThemeIcon size={compact ? 17 : 19} />
        ) : (
          <Icon name={resolvedTheme === "dark" ? "moon" : "sun"} size={compact ? 16 : 18} />
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-40 rounded-2xl shadow-xl border p-1.5 z-50"
          style={{ background: "var(--card-bg)", borderColor: "var(--line)" }}
        >
          <ThemeOption icon={<Icon name="sun" size={15} />} label={t("theme_light")} active={theme === "light"} onClick={() => { setTheme("light"); setOpen(false); }} />
          <ThemeOption icon={<Icon name="moon" size={15} />} label={t("theme_dark")} active={theme === "dark"} onClick={() => { setTheme("dark"); setOpen(false); }} />
          <ThemeOption icon={<AutoThemeIcon size={16} />} label={t("theme_auto")} active={theme === "auto"} onClick={() => { setTheme("auto"); setOpen(false); }} />
        </div>
      )}
    </div>
  );
}

function AutoThemeIcon({ size }: { size: number }) {
  return (
    <span className="relative inline-flex items-center justify-center shrink-0" style={{ width: size + 3, height: size + 3 }} aria-hidden>
      <Icon name="sun" size={size} />
      <span
        className="absolute flex items-center justify-center rounded-full text-[7px] font-extrabold leading-none"
        style={{
          right: -1,
          bottom: -1,
          width: 10,
          height: 10,
          color: "#ffffff",
          background: "var(--primary)",
          boxShadow: "0 0 0 1.5px var(--card-bg)",
          fontFamily: "var(--font-heading)",
        }}
      >
        A
      </span>
    </span>
  );
}

function ThemeOption({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors text-left"
      style={{
        background: active ? "var(--primary-tint)" : "transparent",
        color: active ? "var(--primary)" : "var(--ink)",
        fontWeight: active ? 700 : 600,
      }}
    >
      {icon}
      <span>{label}</span>
      {active && <span className="ml-auto text-xs">✓</span>}
    </button>
  );
}
