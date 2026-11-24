"use client";

import { useState } from "react";
import Icon from "./Icon";
import { useI18n } from "@/i18n/I18nContext";

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [marketing, setMarketing] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const { t } = useI18n();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, marketing }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Настана грешка");
        setStatus("error");
        return;
      }
      setStatus("done");
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch {
      setError("Настана грешка. Обидете се повторно.");
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="card-surface p-10 text-center">
        <span className="flex items-center justify-center rounded-full mx-auto mb-4" style={{ width: 56, height: 56, background: "#e8f7ee" }}>
          <Icon name="check" size={26} className="text-[#1e7a44]" />
        </span>
        <h3 className="font-bold text-lg mb-2 text-[var(--ink)]">{t("contact_success_title")}</h3>
        <p className="text-sm text-[var(--ink-soft)]">{t("contact_success_desc")}</p>
        <button className="btn btn-outline mt-6" onClick={() => setStatus("idle")}>{t("contact_new_message")}</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card-surface p-8 grid sm:grid-cols-2 gap-4">
      <div>
        <label className="label-field">{t("contact_name_label")}</label>
        <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div>
        <label className="label-field">{t("contact_email_label")}</label>
        <input required type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </div>
      <div>
        <label className="label-field">{t("contact_phone_label")}</label>
        <input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      </div>
      <div>
        <label className="label-field">{t("contact_subject_label")}</label>
        <input className="input-field" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="SMART Card inquiry" />
      </div>
      <div className="sm:col-span-2">
        <label className="label-field">{t("contact_message_label")}</label>
        <textarea required rows={5} className="input-field" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
      </div>

      <label className="sm:col-span-2 flex items-start gap-3 text-sm rounded-xl p-4" style={{ background: "var(--primary-tint)" }}>
        <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#F66A2D]" />
        <span>
          {t("contact_consent_label")}{" "}
          <a href="/gdpr" target="_blank" className="font-semibold underline">{t("footer_privacy")}</a>.
        </span>
      </label>

      {error && <p className="sm:col-span-2 text-sm text-red-600">{error}</p>}
      <button disabled={status === "loading"} type="submit" className="btn btn-primary sm:col-span-2">
        {status === "loading" ? t("contact_sending") : t("contact_send_btn")}
      </button>
    </form>
  );
}
