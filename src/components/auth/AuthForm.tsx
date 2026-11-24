"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Icon from "../Icon";
import { useI18n } from "@/i18n/I18nContext";

const demoCreds = {
  user: { email: "demo@aps-m.net", password: "test1234" },
  admin: { email: "admin@aps-m.net", password: "admin1234" },
};

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const params = useSearchParams();
  const next = params.get("next") || "/account";
  const { t } = useI18n();

  const [busyRole, setBusyRole] = useState<"user" | "admin" | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consentTerms, setConsentTerms] = useState(false);
  const [consentMarketing, setConsentMarketing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function finishLogin(role: string) {
    // Hard navigation guarantees the server render reads the freshly set cookie.
    const destination = role === "admin" ? "/admin" : mode === "register" ? "/account" : next;
    window.location.href = destination;
  }

  async function instantLogin(role: "user" | "admin") {
    setError(null);
    setBusyRole(role);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(demoCreds[role]),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Неуспешна инстант најава");
        setBusyRole(null);
        return;
      }
      finishLogin(data.user.role);
    } catch {
      setError("Настана грешка. Обидете се повторно.");
      setBusyRole(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const body =
        mode === "register"
          ? { name, email, phone, password, consentTerms, consentMarketing }
          : { email, password };
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Настана грешка");
        setLoading(false);
        return;
      }
      finishLogin(data.user.role);
    } catch {
      setError("Настана грешка. Обидете се повторно.");
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto card-surface p-8">
      <h1 className="font-extrabold text-2xl mb-2 text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
        {mode === "login" ? t("auth_login_title") : t("auth_register_title")}
      </h1>
      <p className="text-sm text-[var(--ink-soft)] mb-6">
        {mode === "login" ? t("auth_test_phase_hint") : t("auth_test_phase_hint")}
      </p>

      {mode === "login" && (
        <>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <button
              type="button"
              disabled={busyRole !== null}
              onClick={() => instantLogin("user")}
              className="flex flex-col items-center gap-2 py-6 rounded-2xl border-2 transition-all hover:-translate-y-0.5"
              style={{
                borderColor: busyRole === "user" ? "var(--primary)" : "var(--line)",
                background: busyRole === "user" ? "var(--primary-tint)" : "var(--card-bg)",
              }}
            >
              <span className="flex items-center justify-center rounded-xl" style={{ width: 46, height: 46, background: "var(--primary-tint)" }}>
                <Icon name="user" size={22} className="text-[var(--primary)]" />
              </span>
              <span className="font-bold text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
                {busyRole === "user" ? "..." : t("auth_user_card")}
              </span>
              <span className="text-xs text-[var(--ink-lightest)]">{t("auth_user_hint")}</span>
            </button>

            <button
              type="button"
              disabled={busyRole !== null}
              onClick={() => instantLogin("admin")}
              className="flex flex-col items-center gap-2 py-6 rounded-2xl border-2 transition-all hover:-translate-y-0.5"
              style={{
                borderColor: busyRole === "admin" ? "var(--primary)" : "var(--line)",
                background: busyRole === "admin" ? "var(--primary-tint)" : "var(--card-bg)",
              }}
            >
              <span className="flex items-center justify-center rounded-xl" style={{ width: 46, height: 46, background: "var(--primary-tint)" }}>
                <Icon name="briefcase" size={22} className="text-[var(--primary)]" />
              </span>
              <span className="font-bold text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
                {busyRole === "admin" ? "..." : t("auth_admin_card")}
              </span>
              <span className="text-xs text-[var(--ink-lightest)]">{t("auth_admin_hint")}</span>
            </button>
          </div>

          {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

          <button
            type="button"
            className="w-full text-sm font-semibold text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors mb-6"
            onClick={() => setShowManual((v) => !v)}
          >
            {showManual ? t("auth_manual_hide") : t("auth_manual_toggle")}
          </button>

          {showManual && (
            <form onSubmit={handleSubmit} className="grid gap-4">
              <div>
                <label className="label-field">{t("auth_email_label")}</label>
                <input required type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@domain.com" />
              </div>
              <div>
                <label className="label-field">{t("auth_password_label")}</label>
                <input required type="password" minLength={6} className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
              </div>
              <button disabled={loading} type="submit" className="btn btn-dark btn-block">
                {loading ? "..." : t("auth_login_btn")}
              </button>
            </form>
          )}
        </>
      )}

      {mode === "register" && (
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div>
            <label className="label-field">{t("auth_fullname_label")}</label>
            <input required className="input-field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Marko Markovski" />
          </div>
          <div>
            <label className="label-field">{t("auth_email_label")}</label>
            <input required type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@domain.com" />
          </div>
          <div>
            <label className="label-field">{t("auth_phone_label")}</label>
            <input className="input-field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+389 70 000 000" />
          </div>
          <div>
            <label className="label-field">{t("auth_password_label")}</label>
            <input required type="password" minLength={6} className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>

          <div className="grid gap-3 rounded-xl p-4" style={{ background: "var(--primary-tint)" }}>
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" required checked={consentTerms} onChange={(e) => setConsentTerms(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#F66A2D]" />
              <span>
                {t("auth_terms_agree")}{" "}
                <Link href="/gdpr" target="_blank" className="font-semibold underline">{t("auth_terms_link")}</Link>{" "}
                {t("auth_terms_suffix")}
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={consentMarketing} onChange={(e) => setConsentMarketing(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#F66A2D]" />
              <span>{t("auth_marketing_agree")}</span>
            </label>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button disabled={loading} type="submit" className="btn btn-primary btn-block mt-2">
            {loading ? "..." : t("auth_register_btn")}
            {!loading && <Icon name="arrow" size={16} />}
          </button>
        </form>
      )}

      <p className="text-sm text-[var(--ink-soft)] mt-6 text-center">
        {mode === "login" ? (
          <>{t("auth_no_account")} <Link href="/register" className="font-semibold text-[var(--link-color)] underline">{t("auth_register_btn")}</Link></>
        ) : (
          <>{t("auth_have_account")} <Link href="/login" className="font-semibold text-[var(--link-color)] underline">{t("auth_login_btn")}</Link></>
        )}
      </p>
    </div>
  );
}
