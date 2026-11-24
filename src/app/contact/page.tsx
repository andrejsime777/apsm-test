"use client";

import Reveal from "@/components/Reveal";
import ContactForm from "@/components/ContactForm";
import Icon from "@/components/Icon";
import { useI18n } from "@/i18n/I18nContext";

export default function ContactPage() {
  const { t } = useI18n();

  const contactInfo = [
    { icon: "phone", label: "Телефон / Phone", value: "+389 78 / 444 - 411" },
    { icon: "mail", label: "Е-маил / Email", value: "info@aps-m.net" },
    { icon: "pin", label: "Локација / Office", value: "ул. Перо Наков бр. 10, Скопје" },
    { icon: "instagram", label: "Instagram", value: "@aps__m" },
  ];

  return (
    <main>
      <section className="section pb-10" style={{ background: "linear-gradient(180deg, var(--cream) 0%, var(--bg-soft) 100%)" }}>
        <div className="container-app text-center">
          <Reveal>
            <p className="eyebrow mb-3">{t("contact_eyebrow")}</p>
            <h1 className="font-extrabold tracking-tight text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(2rem,4vw,3rem)" }}>
              {t("contact_title")}
            </h1>
            <p className="mt-4 text-[var(--ink-soft)] max-w-xl mx-auto">
              {t("contact_subtitle")}
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section pt-0">
        <div className="container-app grid lg:grid-cols-[0.8fr_1.2fr] gap-10">
          <Reveal>
            <div className="grid gap-4">
              {contactInfo.map((c) => (
                <div key={c.label} className="card-surface p-6 flex items-center gap-4">
                  <span className="flex items-center justify-center rounded-xl shrink-0" style={{ width: 46, height: 46, background: "var(--primary-tint)" }}>
                    <Icon name={c.icon} size={20} className="text-[var(--primary)]" />
                  </span>
                  <div>
                    <p className="text-xs text-[var(--ink-lightest)] uppercase tracking-wide">{c.label}</p>
                    <p className="font-bold text-[var(--ink)]">{c.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={120}>
            <ContactForm />
          </Reveal>
        </div>
      </section>
    </main>
  );
}
