"use client";

import Reveal from "@/components/Reveal";
import Icon from "@/components/Icon";
import { gdprSections, cookieCategories } from "@/data/gdpr";
import { useI18n } from "@/i18n/I18nContext";

export default function GdprPage() {
  const { locale } = useI18n();
  const isEn = locale === "en";

  return (
    <main>
      <section className="section pb-8" style={{ background: "linear-gradient(180deg, var(--cream) 0%, var(--bg-soft) 100%)" }}>
        <div className="container-app text-center max-w-3xl">
          <Reveal>
            <p className="eyebrow mb-3">GDPR</p>
            <h1 className="font-extrabold tracking-tight text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(2rem,4vw,3rem)" }}>
              {isEn ? "Privacy Policy (GDPR)" : "Политика за приватност"}
            </h1>
            <p className="mt-4 text-[var(--ink-soft)]">
              {isEn ? "Last updated: " : "Последно ажурирање: "}{new Date().toLocaleDateString(isEn ? "en-US" : "mk-MK")} · APS-M Marketing, Skopje
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section pt-4">
        <div className="container-app max-w-3xl">
          <div className="flex flex-col gap-5">
            {gdprSections.map((sec, idx) => (
              <Reveal key={sec.title} delay={idx * 40}>
                <div className="card-surface p-7">
                  <h2 className="font-bold text-lg mb-3 text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>{sec.title}</h2>
                  <p className="text-sm leading-relaxed text-[var(--ink-soft)]">{sec.body}</p>
                </div>
              </Reveal>
            ))}

            <Reveal>
              <div className="card-surface p-7">
                <h2 className="font-bold text-lg mb-4 text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
                  {isEn ? "Cookie Categories" : "Категории на колачиња"}
                </h2>
                <div className="grid gap-3">
                  {cookieCategories.map((c) => (
                    <div key={c.key} className="flex items-start gap-3 rounded-xl p-4" style={{ background: "var(--primary-tint)" }}>
                      <Icon name={c.required ? "check" : "grid"} size={18} className="text-[var(--primary)] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-sm text-[var(--ink)]">
                          {c.title} {c.required && <span className="text-xs text-[var(--ink-lightest)]">({isEn ? "always active" : "секогаш активни"})</span>}
                        </p>
                        <p className="text-xs text-[var(--ink-soft)] mt-1">{c.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-[var(--ink-lightest)] mt-4">
                  {isEn
                    ? "You can change your cookie preferences anytime from the cookie banner or via 'Manage Cookies' in your account."
                    : "Вашиот избор за колачиња можете да го промените во секое време од банерот или преку „Управувај со колачиња“ во вашиот профил."}
                </p>
              </div>
            </Reveal>

            <Reveal>
              <div className="rounded-2xl p-7 text-white" style={{ background: "#272829" }}>
                <h2 className="font-bold text-lg mb-3" style={{ fontFamily: "var(--font-heading)" }}>
                  {isEn ? "Privacy Contact" : "Контакт за приватност"}
                </h2>
                <p className="text-sm text-white/70 leading-relaxed">
                  {isEn
                    ? "To exercise your GDPR rights or for any privacy-related questions:"
                    : "За остварување на вашите права или прашања поврзани со заштита на податоците:"}
                </p>
                <div className="mt-4 flex flex-col gap-2 text-sm">
                  <p className="flex items-center gap-2"><Icon name="mail" size={16} className="text-[var(--primary-soft)]" /> info@aps-m.net</p>
                  <p className="flex items-center gap-2"><Icon name="phone" size={16} className="text-[var(--primary-soft)]" /> +389 78 / 444 - 411</p>
                  <p className="flex items-center gap-2"><Icon name="pin" size={16} className="text-[var(--primary-soft)]" /> ул. Перо Наков бр. 10, Скопје</p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </main>
  );
}
