"use client";

import { useEffect, useState } from "react";
import Icon from "../Icon";
import { CardFrontPreview, CardBackPreview, DesignState, SurfaceShape } from "./CardPreview";
import { normalizeQr } from "./qr";

type SavedDesign = {
  id: number;
  name: string;
  mode: DesignState["mode"];
  shape?: SurfaceShape;
  frontBg: string;
  backBg: string;
  accentColor: string;
  textColor: string;
  logoUrl: string | null;
  frontImage: string | null;
  backImage: string | null;
  qrPosition?: string | null;
  qrX?: number | null;
  qrY?: number | null;
  qrSide?: string;
  qrSize?: number;
  fields: Record<string, string>;
  elements: DesignState["elements"];
  createdAt: string;
};

const emptyFields: DesignState["fields"] = {
  fullName: "", position: "", company: "", phone: "", email: "", website: "",
  instagram: "", facebook: "", tiktok: "", whatsapp: "", viber: "",
};

function toDesignState(d: SavedDesign): DesignState {
  return {
    mode: d.mode || "info",
    shape: d.shape || "card",
    frontBg: d.frontBg,
    backBg: d.backBg,
    accentColor: d.accentColor,
    textColor: d.textColor,
    logoUrl: d.logoUrl,
    frontImage: d.frontImage,
    backImage: d.backImage,
    ...normalizeQr(d, d.shape || "card"),
    fields: { ...emptyFields, ...d.fields },
    elements: d.elements || [],
  };
}

export default function SavedDesignsPicker({
  productType,
  onUse,
}: {
  productType: string;
  onUse: (d: Partial<DesignState>) => void;
}) {
  const [designs, setDesigns] = useState<SavedDesign[] | null>(null);
  const [preview, setPreview] = useState<SavedDesign | null>(null);

  useEffect(() => {
    fetch("/api/designs")
      .then((r) => (r.ok ? r.json() : { designs: [] }))
      .then((d) => setDesigns(d.designs || []))
      .catch(() => setDesigns([]));
  }, []);

  if (!designs || designs.length === 0) return null;

  return (
    <>
      <div className="card-surface p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
            Твои зачувани дизајни
          </h2>
          <span className="text-xs text-[var(--ink-lightest)]">{designs.length} зачувани</span>
        </div>
        <p className="text-xs text-[var(--ink-soft)] mb-4">
          Кликни на дизајн за преглед, па „Искористи го овој дизајн“ за да го вчиташ во уредувачот.
        </p>
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
          {designs.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setPreview(d)}
              className="shrink-0 rounded-xl border-2 p-2 transition-all hover:-translate-y-0.5 text-left"
              style={{ borderColor: "var(--line)", width: 150 }}
            >
              <div className="pointer-events-none mb-2">
                <CardFrontPreview design={toDesignState(d)} />
              </div>
              <p className="text-xs font-semibold truncate px-1 text-[var(--ink)]">{d.name}</p>
              <p className="text-[10px] text-[var(--ink-lightest)] px-1">
                {new Date(d.createdAt).toLocaleDateString("mk-MK")}
              </p>
            </button>
          ))}
        </div>
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          style={{ background: "rgba(39,40,41,0.6)", backdropFilter: "blur(2px)" }}
          onClick={() => setPreview(null)}
        >
          <div
            className="rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-auto p-7 shadow-2xl border"
            style={{ background: "var(--card-bg)", borderColor: "var(--line)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-5">
              <div>
                <p className="eyebrow mb-1">Преглед на дизајн</p>
                <h3 className="font-extrabold text-xl text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
                  {preview.name}
                </h3>
                <p className="text-xs text-[var(--ink-soft)] mt-1">
                  Режим: {preview.mode} · Форма: {preview.shape || "card"} · {new Date(preview.createdAt).toLocaleDateString("mk-MK")}
                </p>
              </div>
              <button onClick={() => setPreview(null)} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5" aria-label="Затвори">
                <Icon name="close" size={20} />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 mb-6">
              <div>
                <p className="text-xs text-[var(--ink-soft)] mb-2">Предна страна</p>
                <CardFrontPreview design={toDesignState(preview)} />
              </div>
              {(preview.shape || "card") === "card" && (
                <div>
                  <p className="text-xs text-[var(--ink-soft)] mb-2">Задна страна</p>
                  <CardBackPreview design={toDesignState(preview)} />
                </div>
              )}
            </div>

            {productType === "sticker" && (preview.shape || "card") === "card" && (
              <p className="text-xs mb-4 rounded-lg p-3" style={{ background: "var(--primary-tint)" }}>
                Овој дизајн е направен за картичка. Ќе биде прилагоден на формата на стикерот.
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                className="btn btn-primary sm:flex-1"
                onClick={() => {
                  onUse(toDesignState(preview));
                  setPreview(null);
                }}
              >
                <Icon name="check" size={16} /> Искористи го овој дизајн
              </button>
              <button className="btn btn-outline" onClick={() => setPreview(null)}>
                Откажи
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
