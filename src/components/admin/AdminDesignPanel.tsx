"use client";

import { useState } from "react";
import Icon from "../Icon";
import QrControls from "../designer/QrControls";
import { CardFrontPreview, CardBackPreview, DesignState } from "../designer/CardPreview";
import { QR_ID, normalizeQr, type QrBox } from "../designer/qr";
import { downloadDesignZip } from "@/lib/renderDesign";

const emptyFields: DesignState["fields"] = {
  fullName: "", position: "", company: "", phone: "", email: "", website: "",
  instagram: "", facebook: "", tiktok: "", whatsapp: "", viber: "",
};

type Snapshot = Partial<Omit<DesignState, "qrX" | "qrY">> & {
  name?: string;
  qrX?: number | null;
  qrY?: number | null;
  qrPosition?: string | null;
};

function toState(s: Snapshot): DesignState {
  const shape = s.shape || "card";
  return {
    mode: s.mode || "info",
    shape,
    frontBg: s.frontBg || "#272829",
    backBg: s.backBg || "#272829",
    accentColor: s.accentColor || "#F66A2D",
    textColor: s.textColor || "#ffffff",
    logoUrl: s.logoUrl ?? null,
    frontImage: s.frontImage ?? null,
    backImage: s.backImage ?? null,
    ...normalizeQr(s, shape),
    fields: { ...emptyFields, ...(s.fields || {}) },
    elements: s.elements || [],
  };
}

export default function AdminDesignPanel({
  itemId,
  productName,
  snapshot,
}: {
  itemId: number;
  productName: string;
  snapshot: Snapshot;
}) {
  const [design, setDesign] = useState<DesignState>(() => toState(snapshot));
  const [saved, setSaved] = useState<DesignState>(() => toState(snapshot));
  const [snap, setSnap] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const isCard = design.shape === "card";

  const dirty =
    design.qrX !== saved.qrX || design.qrY !== saved.qrY || design.qrSize !== saved.qrSize || design.qrSide !== saved.qrSide;

  function updateQr(box: QrBox) {
    setDesign((d) => ({ ...d, ...box }));
    setMsg(null);
  }

  async function save() {
    setSaving(true);
    setMsg(null);
    const res = await fetch(`/api/admin/order-items/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qrX: design.qrX, qrY: design.qrY, qrSize: design.qrSize, qrSide: design.qrSide }),
    });
    setSaving(false);
    if (res.ok) {
      setSaved(design);
      setMsg({ ok: true, text: "QR поставките се зачувани ✓" });
    } else {
      setMsg({ ok: false, text: "Грешка при зачувување" });
    }
  }

  const previewProps = {
    design,
    qrEditable: true,
    snap,
    selectedId: selected,
    onSelectElement: setSelected,
    onQrChange: updateQr,
  };

  const fileBase = `nadracka-${itemId}-${(snapshot.name || productName).replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div className="rounded-2xl border p-5 mt-4" style={{ borderColor: "var(--line)", background: "#faf9f6" }}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="font-bold text-sm">Дизајн за печатење · {productName}</p>
        <button
          type="button"
          onClick={() => setSnap((v) => !v)}
          aria-pressed={snap}
          className="btn"
          style={{
            padding: "6px 14px",
            fontSize: "0.75rem",
            background: snap ? "var(--primary-tint)" : "var(--card-bg)",
            color: snap ? "var(--primary-dark)" : "var(--ink)",
            border: `1.5px solid ${snap ? "var(--primary)" : "var(--line)"}`,
          }}
        >
          <Icon name="grid" size={13} /> Мрежа {snap ? "вкл." : "искл."}
        </button>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_260px] gap-6">
        <div className={`grid gap-3 ${isCard ? "sm:grid-cols-2" : "max-w-[220px]"}`}>
          <div>
            <p className="text-xs text-[var(--ink-soft)] mb-1">Предна страна</p>
            <CardFrontPreview {...previewProps} />
          </div>
          {isCard && (
            <div>
              <p className="text-xs text-[var(--ink-soft)] mb-1">Задна страна</p>
              <CardBackPreview {...previewProps} />
            </div>
          )}
        </div>

        <div>
          <QrControls
            qrSide={design.qrSide}
            singleSided={!isCard}
            hint={false}
            onChange={(qrSide) => {
              setDesign((d) => ({ ...d, qrSide }));
              setMsg(null);
            }}
          />
          <p className="text-[11px] text-[var(--ink-lightest)] mt-3">
            Влечи го QR кодот на прегледот, аголот за големина.
            {selected === QR_ID && ` Моментално: ${Math.round(design.qrSize)}% од ширината.`}
          </p>
          <button
            onClick={save}
            disabled={saving || !dirty}
            className="btn btn-dark btn-block mt-4"
            style={{ padding: "10px 18px", fontSize: "0.85rem" }}
          >
            {saving ? "Се зачувува..." : dirty ? "Зачувај QR поставки" : "Нема промени"}
          </button>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <button
              onClick={() => downloadDesignZip(design, fileBase, { includeQr: true })}
              className="btn btn-outline"
              style={{ padding: "9px 10px", fontSize: "0.75rem" }}
            >
              <Icon name="save" size={13} /> ZIP со QR
            </button>
            <button
              onClick={() => downloadDesignZip(design, fileBase, { includeQr: false })}
              className="btn btn-outline"
              style={{ padding: "9px 10px", fontSize: "0.75rem" }}
            >
              <Icon name="save" size={13} /> ZIP без QR
            </button>
          </div>
          {msg && (
            <p className="text-xs text-center mt-2" style={{ color: msg.ok ? "#1e7a44" : "#c0392b" }}>
              {msg.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
