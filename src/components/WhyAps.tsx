"use client";

import Icon from "./Icon";
import Reveal from "./Reveal";
import { useI18n } from "@/i18n/I18nContext";

export default function WhyAps() {
  const { t } = useI18n();

  const items = [
    { title: t("why_item1_title"), text: t("why_item1_text"), icon: "bolt" },
    { title: t("why_item2_title"), text: t("why_item2_text"), icon: "leaf" },
    { title: t("why_item3_title"), text: t("why_item3_text"), icon: "layers" },
    { title: t("why_item4_title"), text: t("why_item4_text"), icon: "brush" },
    { title: t("why_item5_title"), text: t("why_item5_text"), icon: "grid" },
    { title: t("why_item6_title"), text: t("why_item6_text"), icon: "briefcase" },
    { title: t("why_item7_title"), text: t("why_item7_text"), icon: "refresh" },
    { title: t("why_item8_title"), text: t("why_item8_text"), icon: "rocket" },
  ];

  return (
    <section id="why-aps" className="section" style={{ background: "var(--cream)" }}>
      <div className="container-app">
        <Reveal className="text-center max-w-2xl mx-auto mb-14">
          <p className="eyebrow mb-3">{t("why_eyebrow")}</p>
          <h2 className="font-extrabold tracking-tight text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(1.8rem,3.4vw,2.6rem)" }}>
            {t("why_title")}
          </h2>
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((item, idx) => (
            <Reveal key={item.title} delay={idx * 70}>
              <div
                className={`rounded-2xl p-6 h-full border transition-all duration-300 hover:-translate-y-1 ${
                  idx === 0 ? "text-white" : "bg-[var(--card-bg)] text-[var(--ink)]"
                }`}
                style={
                  idx === 0
                    ? { background: "linear-gradient(135deg,#1f2021,#272829)", borderColor: "#272829" }
                    : { borderColor: "var(--line)" }
                }
              >
                <span
                  className="flex items-center justify-center rounded-xl mb-5"
                  style={{
                    width: 46,
                    height: 46,
                    background: idx === 0 ? "rgba(255,255,255,0.12)" : "var(--primary-tint)",
                    color: idx === 0 ? "var(--primary-soft)" : "var(--primary)",
                  }}
                >
                  <Icon name={item.icon} size={22} />
                </span>
                <h3 className="font-bold mb-2" style={{ fontFamily: "var(--font-heading)" }}>{item.title}</h3>
                <p className={`text-sm leading-relaxed ${idx === 0 ? "text-white/70" : "text-[var(--ink-soft)]"}`}>
                  {item.text}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
