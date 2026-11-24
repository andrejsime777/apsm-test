"use client";

import Reveal from "./Reveal";
import { useI18n } from "@/i18n/I18nContext";

export default function OrderProcess() {
  const { t } = useI18n();

  const steps = [
    { number: "01", title: t("order_step1_title"), text: t("order_step1_text") },
    { number: "02", title: t("order_step2_title"), text: t("order_step2_text") },
    { number: "03", title: t("order_step3_title"), text: t("order_step3_text") },
    { number: "04", title: t("order_step4_title"), text: t("order_step4_text") },
  ];

  return (
    <section className="section">
      <div className="container-app">
        <Reveal className="text-center max-w-2xl mx-auto mb-16">
          <p className="eyebrow mb-3">{t("order_eyebrow")}</p>
          <h2 className="font-extrabold tracking-tight text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(1.8rem,3.4vw,2.6rem)" }}>
            {t("order_title")}
          </h2>
        </Reveal>

        <div className="relative grid md:grid-cols-4 gap-8">
          <div className="hidden md:block absolute top-8 left-0 right-0 h-px" style={{ background: "var(--line)" }} />
          {steps.map((step, idx) => (
            <Reveal key={step.number} delay={idx * 120}>
              <div className="relative flex flex-col items-start">
                <div
                  className="relative z-10 flex items-center justify-center rounded-full font-extrabold text-lg mb-6 shadow-md"
                  style={{
                    width: 64,
                    height: 64,
                    background: "linear-gradient(135deg, var(--primary-soft), var(--primary))",
                    color: "#ffffff",
                    fontFamily: "var(--font-heading)",
                  }}
                >
                  {step.number}
                </div>
                <h3 className="font-bold text-lg mb-2 text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>{step.title}</h3>
                <p className="text-sm text-[var(--ink-soft)] leading-relaxed">{step.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
