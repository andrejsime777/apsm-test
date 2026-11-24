"use client";

import Link from "next/link";
import Icon from "./Icon";
import Reveal from "./Reveal";
import { useI18n } from "@/i18n/I18nContext";

export default function CTASection() {
  const { t } = useI18n();

  return (
    <section className="section">
      <div className="container-app">
        <Reveal>
          <div
            className="relative overflow-hidden rounded-[32px] px-8 py-16 md:px-16 md:py-20 text-center text-white"
            style={{ background: "linear-gradient(135deg,#272829,#1f2021)" }}
          >
            <div
              className="absolute -top-24 -left-24 rounded-full blur-3xl opacity-30 pointer-events-none"
              style={{ width: 400, height: 400, background: "radial-gradient(circle, var(--gold-soft), transparent 70%)" }}
            />
            <div
              className="absolute -bottom-24 -right-24 rounded-full blur-3xl opacity-20 pointer-events-none"
              style={{ width: 400, height: 400, background: "radial-gradient(circle, var(--gold-soft), transparent 70%)" }}
            />
            <div className="relative">
              <p className="eyebrow mb-4">{t("cta_eyebrow")}</p>

              <h2
                className="font-extrabold tracking-tight max-w-2xl mx-auto"
                style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(1.9rem,4vw,2.8rem)" }}
              >
                {t("cta_title")}
              </h2>
              <p className="mt-5 text-white/70 max-w-xl mx-auto">
                {t("cta_text")}
              </p>
              <div className="mt-9 flex justify-center">
                <Link href="/products" className="btn btn-primary">
                  {t("cta_btn")} <Icon name="arrow" size={18} />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
