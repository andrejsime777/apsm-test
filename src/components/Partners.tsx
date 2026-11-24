"use client";

import Reveal from "./Reveal";
import { partners } from "@/data/content";
import { useI18n } from "@/i18n/I18nContext";

export default function Partners() {
  const { t } = useI18n();

  return (
    <section className="section" style={{ background: "var(--cream)" }}>
      <div className="container-app">
        <Reveal className="text-center mb-12">
          <p className="eyebrow mb-2">{t("partners_eyebrow")}</p>
          <h2 className="font-extrabold tracking-tight text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(1.5rem,2.8vw,2.1rem)" }}>
            {t("partners_title")}
          </h2>
        </Reveal>
        <Reveal delay={100}>
          <div className="flex flex-wrap justify-center items-center gap-x-12 gap-y-8">
            {partners.map((p) => (
              <div
                key={p}
                className="text-xl font-extrabold tracking-tight text-[var(--ink)]/40 hover:text-[var(--ink)] transition-colors duration-300 cursor-default select-none"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {p}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
