"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import AccountNav from "@/components/account/AccountNav";
import { useI18n } from "@/i18n/I18nContext";
import ProfileLayout, { templateOptions, getSkin, type ProfileData, type ProfileTemplate } from "@/components/site/ProfileLayout";

type Site = ProfileData & { id: number; published: boolean };

const accentPresets = ["#F66A2D", "#B95327", "#272829", "#2a9d8f", "#3a6ea5", "#8e44ad"];

export default function AccountSitePage() {
  const [site, setSite] = useState<Site | null | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/account/site")
      .then((r) => r.json())
      .then((d) => setSite(d.site))
      .catch(() => setSite(null));
  }, []);

  function set<K extends keyof Site>(key: K, value: Site[K]) {
    setSite((s) => (s ? { ...s, [key]: value } : s));
  }

  function onLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => set("logoUrl", reader.result as string);
    reader.readAsDataURL(f);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!site) return;
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/account/site", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(site),
    });
    const data = await res.json();
    setSaving(false);
    if (res.ok) {
      setSite(data.site);
      setMsg({ ok: true, text: "Сајтот е зачуван ✓" });
    } else {
      setMsg({ ok: false, text: data.error || "Настана грешка" });
    }
  }

  if (site === undefined) {
    return <main className="section"><div className="container-app text-center text-[var(--ink-soft)]">Се вчитува...</div></main>;
  }

  if (site === null) {
    return (
      <main className="section">
        <div className="container-app">
          <div className="card-surface max-w-lg mx-auto p-10 text-center">
            <h1 className="font-extrabold text-2xl mb-3" style={{ fontFamily: "var(--font-heading)" }}>Немате APS Профил Сајт</h1>
            <p className="text-[var(--ink-soft)] text-sm mb-6">
              Нарачајте го производот &quot;APS Профил Сајт&quot; за да добиете персонализиран профил.
            </p>
            <Link href="/products/aps-profil-sajt" className="btn btn-primary">Нарачај сега</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="section">
      <div className="container-app">
        <AccountNav />
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <p className="eyebrow mb-2">APS Профил Сајт</p>
            <h1 className="font-extrabold text-3xl" style={{ fontFamily: "var(--font-heading)" }}>Уреди го твојот профил</h1>
            <p className="text-sm text-[var(--ink-soft)] mt-1">aps-m.net/site/{site.slug}</p>
          </div>
          {site.published && (
            <Link href={`/site/${site.slug}`} target="_blank" className="btn btn-outline">
              <Icon name="arrow" size={16} /> Отвори јавно
            </Link>
          )}
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_400px] gap-10 items-start">
          <form onSubmit={handleSave} className="grid gap-6">
            <section className="card-surface p-6">
              <h2 className="font-bold mb-4" style={{ fontFamily: "var(--font-heading)" }}>Избери дизајн</h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {templateOptions.map((t) => {
                  const skin = getSkin(t.id, site.themeColor || "#F66A2D");
                  const active = (site.template || "classic") === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => set("template", t.id)}
                      className="rounded-xl border-2 p-2 transition-transform hover:-translate-y-0.5"
                      style={{ borderColor: active ? "var(--primary)" : "var(--line)", background: active ? "var(--primary-tint)" : "var(--card-bg)" }}
                    >
                      <div className="rounded-lg overflow-hidden mb-2" style={{ ...skin.page, height: 54, position: "relative" }}>
                        <div style={{ ...skin.header, height: 20 }} />
                        <div style={{ width: 18, height: 18, borderRadius: "50%", background: site.themeColor || "#F66A2D", border: `2px solid ${skin.ring}`, margin: "-9px auto 0" }} />
                        <div style={{ width: "50%", height: 4, borderRadius: 2, background: skin.text, opacity: 0.8, margin: "4px auto 3px" }} />
                        <div style={{ width: "34%", height: 3, borderRadius: 2, background: skin.muted, margin: "0 auto" }} />
                      </div>
                      <p className="text-xs font-bold">{t.label}</p>
                      <p className="text-[10px] text-[var(--ink-lightest)]">{t.hint}</p>
                    </button>
                  );
                })}
              </div>

              <p className="label-field mt-5">Акцент боја</p>
              <div className="flex flex-wrap gap-2 items-center">
                {accentPresets.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => set("themeColor", c)}
                    className="rounded-full border-2 transition-transform hover:scale-110"
                    style={{ width: 30, height: 30, background: c, borderColor: site.themeColor === c ? "var(--primary)" : "var(--line)" }}
                  />
                ))}
                <input type="color" value={site.themeColor || "#F66A2D"} onChange={(e) => set("themeColor", e.target.value)} style={{ width: 40, height: 30 }} />
              </div>
            </section>

            <section className="card-surface p-6 grid sm:grid-cols-2 gap-4">
              <h2 className="sm:col-span-2 font-bold" style={{ fontFamily: "var(--font-heading)" }}>Профил</h2>
              <div className="sm:col-span-2">
                <label className="label-field">Профилна слика</label>
                <div className="flex items-center gap-4">
                  {site.logoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={site.logoUrl} alt="" style={{ width: 52, height: 52, borderRadius: "50%", objectFit: "cover" }} />
                  )}
                  <input type="file" accept="image/*" onChange={onLogo} className="text-sm" />
                  {site.logoUrl && (
                    <button type="button" className="text-sm text-red-600 font-semibold" onClick={() => set("logoUrl", null)}>Отстрани</button>
                  )}
                </div>
              </div>
              <Field label="Име и презиме" value={site.fullName} onChange={(v) => set("fullName", v)} placeholder="Марко Марковски" />
              <Field label="Работна позиција" value={site.jobTitle} onChange={(v) => set("jobTitle", v)} placeholder="Основач" />
              <Field label="Компанија" value={site.companyName} onChange={(v) => set("companyName", v)} placeholder="Моја Фирма ДООЕЛ" />
              <Field label="Име на бизнис (интерно)*" value={site.businessName} onChange={(v) => set("businessName", v)} required />
              <Field label="Слоган" value={site.tagline} onChange={(v) => set("tagline", v)} placeholder="Дигитални решенија" />
              <div className="sm:col-span-2">
                <label className="label-field">Био</label>
                <textarea className="input-field" rows={4} value={site.bio || ""} onChange={(e) => set("bio", e.target.value)} />
              </div>
            </section>

            <section className="card-surface p-6 grid sm:grid-cols-2 gap-4">
              <h2 className="sm:col-span-2 font-bold" style={{ fontFamily: "var(--font-heading)" }}>Контакт и линкови</h2>
              <Field label="Телефон" value={site.phone} onChange={(v) => set("phone", v)} />
              <Field label="Е-маил" value={site.email} onChange={(v) => set("email", v)} />
              <Field label="Веб сајт" value={site.website} onChange={(v) => set("website", v)} />
              <Field label="WhatsApp" value={site.whatsapp} onChange={(v) => set("whatsapp", v)} />
              <Field label="Viber" value={site.viber} onChange={(v) => set("viber", v)} />
              <Field label="Instagram" value={site.instagram} onChange={(v) => set("instagram", v)} />
              <Field label="Facebook" value={site.facebook} onChange={(v) => set("facebook", v)} />
              <Field label="TikTok" value={site.tiktok} onChange={(v) => set("tiktok", v)} />
              <Field label="LinkedIn" value={site.linkedin} onChange={(v) => set("linkedin", v)} />
            </section>

            <div className="card-surface p-6">
              <label className="flex items-center gap-3 mb-4">
                <input type="checkbox" checked={!!site.published} onChange={(e) => set("published", e.target.checked)} className="w-5 h-5 accent-[#F66A2D]" />
                <span className="text-sm font-semibold">Објави го профилот јавно</span>
              </label>
              {msg && (
                <p className="text-sm mb-3" style={{ color: msg.ok ? "#1e7a44" : "#c0392b" }}>{msg.text}</p>
              )}
              <button disabled={saving} type="submit" className="btn btn-primary btn-block">
                {saving ? "Се зачувува..." : "Зачувај промени"}
              </button>
            </div>
          </form>

          <div className="lg:sticky lg:top-24">
            <p className="label-field text-center">Преглед во живо</p>
            <div className="rounded-3xl overflow-hidden border" style={{ borderColor: "var(--line)" }}>
              <ProfileLayout data={site} preview />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
}: {
  label: string;
  value?: string | null;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="label-field">{label}</label>
      <input
        className="input-field"
        required={required}
        value={value || ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
