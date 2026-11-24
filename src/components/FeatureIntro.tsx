"use client";

import Icon from "./Icon";
import Reveal from "./Reveal";
import { useI18n } from "@/i18n/I18nContext";

export default function FeatureIntro() {
  const { t } = useI18n();

  const features = [
    {
      icon: "tap",
      title: t("how_step1_title"),
      text: t("how_step1_text"),
    },
    {
      icon: "qr",
      title: t("how_step2_title"),
      text: t("how_step2_text"),
    },
    {
      icon: "save",
      title: t("how_step3_title"),
      text: t("how_step3_text"),
    },
  ];

  return (
    <section id="how-it-works" className="section">
      <div className="container-app">
        <Reveal className="text-center max-w-2xl mx-auto">
          <p className="eyebrow mb-3">{t("how_eyebrow")}</p>
          <h2 className="font-extrabold tracking-tight text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(1.8rem,3.4vw,2.6rem)" }}>
            {t("how_title")}
          </h2>
          <p className="mt-4 text-[var(--ink-soft)]">
            {t("how_subtitle")}
          </p>
        </Reveal>

        <div className="mt-14 grid md:grid-cols-3 gap-6">
          {features.map((f, idx) => (
            <Reveal key={f.title} delay={idx * 120}>
              <div className="card-surface p-8 h-full">
                <span
                  className="flex items-center justify-center rounded-2xl mb-6"
                  style={{ width: 56, height: 56, background: "linear-gradient(135deg, var(--primary-soft), var(--primary))" }}
                >
                  <Icon name={f.icon} size={26} className="text-[#1a1406]" />
                </span>
                <h3 className="text-lg font-bold mb-2 text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>{f.title}</h3>
                <p className="text-sm text-[var(--ink-soft)] leading-relaxed">{f.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
