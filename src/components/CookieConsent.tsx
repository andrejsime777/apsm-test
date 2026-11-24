"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { useI18n } from "@/i18n/I18nContext";

const STORAGE_KEY = "apsm_cookie_consent_v1";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const { locale } = useI18n();

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(STORAGE_KEY)) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  function decide(opts: { analytics: boolean; marketing: boolean }) {
    const payload = { ...opts, necessary: true, at: new Date().toISOString() };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
    fetch("/api/consents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel: "cookie", ...payload }),
    }).catch(() => {});
    setVisible(false);
  }

  if (!visible) return null;

  const isEn = locale === "en";

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[60] p-4 md:p-6 animate-in slide-in-from-bottom duration-300">
      <div
        className="max-w-3xl mx-auto rounded-2xl shadow-2xl p-6 text-white"
        style={{ background: "#272829", border: "1px solid rgba(255,255,255,0.12)" }}
      >
        <div className="flex items-start gap-4">
          <span className="hidden sm:flex items-center justify-center rounded-xl shrink-0" style={{ width: 44, height: 44, background: "var(--primary-tint)" }}>
            <Icon name="save" size={22} className="text-[var(--primary)]" />
          </span>
          <div className="flex-1">
            <p className="font-bold mb-1" style={{ fontFamily: "var(--font-heading)" }}>
              {isEn ? "Cookies & Privacy" : "Колачиња и приватност"}
            </p>
            <p className="text-sm text-white/70 leading-relaxed">
              {isEn
                ? "We use essential cookies to power the cart and authentication, and with your consent, analytical & marketing cookies to enhance your experience. Read more in our "
                : "Користиме колачиња за да функционираат кошничката и најавата, а по ваша согласност и за аналитика и маркетинг. Повеќе во нашата "}
              <Link href="/gdpr" className="underline font-semibold" style={{ color: "var(--primary-soft)" }}>
                {isEn ? "Privacy Policy (GDPR)" : "Политика за приватност"}
              </Link>.
            </p>

            {expanded && (
              <div className="mt-4 grid gap-3 text-sm">
                <Toggle
                  label={isEn ? "Essential" : "Неопходни"}
                  text={isEn ? "Shopping cart, session, security" : "Кошничка, најава, безбедност"}
                  checked
                  disabled
                  onChange={() => {}}
                />
                <Toggle
                  label={isEn ? "Analytics" : "Аналитички"}
                  text={isEn ? "Help us improve user experience" : "Подобрување на искуството"}
                  checked={analytics}
                  onChange={setAnalytics}
                />
                <Toggle
                  label={isEn ? "Marketing" : "Маркетиншки"}
                  text={isEn ? "Personalized offers & campaigns" : "Персонализирани понуди"}
                  checked={marketing}
                  onChange={setMarketing}
                />
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                className="btn btn-primary"
                style={{ padding: "10px 22px" }}
                onClick={() => decide({ analytics: true, marketing: true })}
              >
                {isEn ? "Accept All" : "Прифати сѐ"}
              </button>
              {expanded && (
                <button
                  className="btn btn-outline-light"
                  style={{ padding: "10px 22px" }}
                  onClick={() => decide({ analytics, marketing })}
                >
                  {isEn ? "Save Preferences" : "Зачувај избор"}
                </button>
              )}
              <button
                className="btn btn-outline-light"
                style={{ padding: "10px 22px" }}
                onClick={() => decide({ analytics: false, marketing: false })}
              >
                {isEn ? "Essential Only" : "Само неопходни"}
              </button>
              <button
                className="btn btn-outline-light"
                style={{ padding: "10px 22px" }}
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? (isEn ? "Hide ▲" : "Сокриј ▲") : isEn ? "Customize ▼" : "Прилагоди ▼"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Toggle({
  label,
  text,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  text: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className={`flex items-center justify-between gap-4 rounded-xl px-4 py-3 ${disabled ? "opacity-70" : "cursor-pointer"}`} style={{ background: "rgba(255,255,255,0.06)" }}>
      <span>
        <span className="font-semibold block">{label}</span>
        <span className="text-xs text-white/60">{text}</span>
      </span>
      <input
        type="checkbox"
        className="w-5 h-5 accent-[#F66A2D]"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}
