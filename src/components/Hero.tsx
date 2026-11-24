"use client";

import Image from "next/image";
import Link from "next/link";
import Icon from "./Icon";
import Reveal from "./Reveal";
import { resolveBrandAsset } from "@/lib/brandAssets";
import { useI18n } from "@/i18n/I18nContext";

export default function Hero() {
  // Original uploaded file (webp) — served untouched.
  const mockup = resolveBrandAsset("hero-mockup") || "/images/hero-card.png";
  const { t } = useI18n();

  return (
    <section className="relative overflow-hidden" style={{ background: "linear-gradient(180deg, var(--cream) 0%, var(--bg-soft) 60%)" }}>
      <div
        className="absolute -top-40 -right-40 rounded-full opacity-40 blur-3xl pointer-events-none"
        style={{ width: 520, height: 520, background: "radial-gradient(circle, var(--primary-soft), transparent 70%)" }}
      />
      <div className="container-app relative grid lg:grid-cols-2 gap-6 lg:gap-14 items-center pt-6 pb-12 lg:py-24">
        <Reveal className="order-2 lg:order-1" delay={120}>
          <p className="eyebrow mb-4">{t("hero_eyebrow")}</p>

          <h1
            className="font-extrabold leading-[1.06] tracking-tight text-[var(--ink)]"
            style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(1.9rem,4.6vw,3.2rem)" }}
          >
            {t("hero_title")}
          </h1>

          <p className="hidden md:block mt-6 text-lg text-[var(--ink-soft)] max-w-xl">
            {t("hero_desc")}
          </p>

          <div className="mt-7 md:mt-9 flex flex-wrap gap-3 md:gap-4">
            <Link href="/products" className="btn btn-primary">
              {t("hero_cta_primary")} <Icon name="arrow" size={18} />
            </Link>
            <Link href="/#how-it-works" className="btn btn-outline">
              {t("hero_cta_secondary")}
            </Link>
          </div>

          <div className="mt-8 md:mt-12 flex items-center justify-between sm:justify-start gap-3 sm:gap-8 flex-nowrap">
            <div className="min-w-0 text-center sm:text-left">
              <p className="text-xl sm:text-2xl font-extrabold text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>2000+</p>
              <p className="text-[11px] sm:text-sm text-[var(--ink-soft)] leading-tight">{t("hero_stat_cards")}</p>
            </div>
            <div className="w-px h-8 sm:h-10 bg-[var(--line)] shrink-0" />
            <div className="min-w-0 text-center sm:text-left">
              <p className="text-xl sm:text-2xl font-extrabold text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>150+</p>
              <p className="text-[11px] sm:text-sm text-[var(--ink-soft)] leading-tight">{t("hero_stat_businesses")}</p>
            </div>
            <div className="w-px h-8 sm:h-10 bg-[var(--line)] shrink-0" />
            <div className="min-w-0 text-center sm:text-left">
              <p className="text-xl sm:text-2xl font-extrabold text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>4.9★</p>
              <p className="text-[11px] sm:text-sm text-[var(--ink-soft)] leading-tight">{t("hero_stat_rating")}</p>
            </div>
          </div>
        </Reveal>

        <Reveal className="order-1 lg:order-2">
          <div className="relative flex justify-center lg:justify-end">
            <div
              className="absolute rounded-full blur-3xl opacity-50 pointer-events-none"
              style={{ width: "min(380px, 90vw)", height: "min(380px, 90vw)", background: "radial-gradient(circle, var(--primary-soft), transparent 70%)" }}
            />
            <div className="relative z-10 float-anim w-[min(290px,70vw)] sm:w-[min(360px,70vw)] lg:w-[420px]">
              <Image
                src={mockup}
                alt="APS-M SMART"
                width={2477}
                height={3750}
                priority
                unoptimized
                className="w-full h-auto drop-shadow-2xl"
              />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
