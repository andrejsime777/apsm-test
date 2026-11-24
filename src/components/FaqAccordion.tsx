"use client";

import { useState } from "react";
import Icon from "./Icon";
import { faqs } from "@/data/content";
import { useI18n } from "@/i18n/I18nContext";

export default function FaqAccordion() {
  const [open, setOpen] = useState<number | null>(0);
  const { locale } = useI18n();

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-4">
      {faqs.map((item, idx) => {
        const isOpen = open === idx;
        const q = locale === "en" && "q_en" in item ? item.q_en : item.q;
        const a = locale === "en" && "a_en" in item ? item.a_en : item.a;

        return (
          <div key={item.q} className="card-surface overflow-hidden">
            <button
              className="w-full flex items-center justify-between gap-4 p-6 text-left"
              onClick={() => setOpen(isOpen ? null : idx)}
              aria-expanded={isOpen}
            >
              <span className="font-bold text-[var(--ink)]">{q}</span>
              <span
                className="shrink-0 flex items-center justify-center rounded-full transition-transform duration-300"
                style={{
                  width: 32,
                  height: 32,
                  background: "var(--primary-tint)",
                  color: "var(--primary-dark)",
                  transform: isOpen ? "rotate(45deg)" : "rotate(0deg)",
                }}
              >
                <Icon name="close" size={16} />
              </span>
            </button>
            <div
              className="grid transition-all duration-300 px-6"
              style={{ gridTemplateRows: isOpen ? "1fr" : "0fr", paddingBottom: isOpen ? 24 : 0 }}
            >
              <div className="overflow-hidden">
                <p className="text-sm text-[var(--ink-soft)] leading-relaxed">{a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
