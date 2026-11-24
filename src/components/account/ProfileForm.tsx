"use client";

import { useState } from "react";
import Icon from "../Icon";
import { useI18n } from "@/i18n/I18nContext";

export type ProfileInitial = {
  name: string;
  phone: string | null;
  shippingName: string | null;
  shippingPhone: string | null;
  shippingAddress: string | null;
  shippingCity: string | null;
  shippingNotes: string | null;
};

export default function ProfileForm({ initial }: { initial: ProfileInitial }) {
  const [form, setForm] = useState({
    name: initial.name,
    phone: initial.phone || "",
    shippingName: initial.shippingName || "",
    shippingPhone: initial.shippingPhone || "",
    shippingAddress: initial.shippingAddress || "",
    shippingCity: initial.shippingCity || "",
    shippingNotes: initial.shippingNotes || "",
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const { t } = useI18n();

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const copyFromProfile = () =>
    setForm((f) => ({
      ...f,
      shippingName: f.shippingName || f.name,
      shippingPhone: f.shippingPhone || f.phone,
    }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/account/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json().catch(() => null);
    setSaving(false);
    if (res.ok) {
      setMsg({ ok: true, text: t("account_saved_success") });
    } else {
      setMsg({ ok: false, text: d?.error || "Настана грешка" });
    }
  }

  return (
    <form onSubmit={save} className="grid gap-6">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="label-field">{t("checkout_name_label")} *</label>
          <input required minLength={2} className="input-field" value={form.name} onChange={set("name")} />
        </div>
        <div>
          <label className="label-field">{t("checkout_phone_label")}</label>
          <input className="input-field" value={form.phone} onChange={set("phone")} placeholder="+389 70 000 000" />
        </div>
      </div>

      <div className="border-t pt-6" style={{ borderColor: "var(--line)" }}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="font-bold text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>{t("account_shipping_info")}</h3>
          <button type="button" onClick={copyFromProfile} className="text-xs font-semibold text-[var(--primary)] underline underline-offset-2">
            {t("account_copy_from_personal")}
          </button>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label-field">{t("account_shipping_recipient")}</label>
            <input className="input-field" value={form.shippingName} onChange={set("shippingName")} placeholder="John Doe" />
          </div>
          <div>
            <label className="label-field">{t("account_shipping_phone")}</label>
            <input className="input-field" value={form.shippingPhone} onChange={set("shippingPhone")} placeholder="+389 70 000 000" />
          </div>
          <div>
            <label className="label-field">{t("account_shipping_city")}</label>
            <input className="input-field" value={form.shippingCity} onChange={set("shippingCity")} placeholder="Skopje" />
          </div>
          <div>
            <label className="label-field">{t("account_shipping_address")}</label>
            <input className="input-field" value={form.shippingAddress} onChange={set("shippingAddress")} placeholder="Street name and number" />
          </div>
          <div className="sm:col-span-2">
            <label className="label-field">{t("account_shipping_notes")}</label>
            <textarea className="input-field" rows={2} value={form.shippingNotes} onChange={set("shippingNotes")} placeholder="Entrance, floor, working hours..." />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button disabled={saving} type="submit" className="btn btn-dark" style={{ padding: "10px 22px" }}>
          {saving ? "..." : t("account_save_btn")}
        </button>
        {msg && (
          <p className="text-sm" style={{ color: msg.ok ? "#1e7a44" : "#c0392b" }}>
            {msg.text}
          </p>
        )}
      </div>
      <p className="text-xs text-[var(--ink-lightest)] flex items-center gap-2 -mt-2">
        <Icon name="check" size={14} className="text-[var(--primary)]" />
        Email cannot be changed directly. To request account deletion contact info@aps-m.net.
      </p>
    </form>
  );
}
