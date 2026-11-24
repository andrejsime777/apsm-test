"use client";

import Reveal from "@/components/Reveal";
import FaqAccordion from "@/components/FaqAccordion";
import CTASection from "@/components/CTASection";
import { useI18n } from "@/i18n/I18nContext";

export default function FaqPage() {
  const { t } = useI18n();

  return (
    <main>
      <section className="section pb-6" style={{ background: "linear-gradient(180deg, var(--cream) 0%, var(--bg-soft) 100%)" }}>
        <div className="container-app text-center">
          <Reveal>
            <p className="eyebrow mb-3">{t("faq_eyebrow")}</p>
            <h1 className="font-extrabold tracking-tight text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(2rem,4vw,3rem)" }}>
              {t("faq_title")}
            </h1>
            <p className="mt-4 text-[var(--ink-soft)] max-w-xl mx-auto">
              {t("faq_subtitle")}
            </p>
          </Reveal>
        </div>
      </section>
      <section className="section pt-10">
        <div className="container-app">
          <Reveal>
            <FaqAccordion />
          </Reveal>
        </div>
      </section>
      <CTASection />
    </main>
  );
}
