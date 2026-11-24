"use client";

import { CardFrontPreview, CardBackPreview, DesignState } from "../designer/CardPreview";
import { normalizeQr } from "../designer/qr";

const emptyFields: DesignState["fields"] = {
  fullName: "",
  position: "",
  company: "",
  phone: "",
  email: "",
  website: "",
  instagram: "",
  facebook: "",
  tiktok: "",
  whatsapp: "",
  viber: "",
};

export type OrderDesignSnapshot = {
  name: string;
  mode?: "info" | "upload" | "custom";
  shape?: string;
  frontBg: string;
  backBg: string;
  accentColor: string;
  textColor: string;
  logoUrl: string | null;
  frontImage?: string | null;
  backImage?: string | null;
  qrPosition?: string | null;
  qrX?: number | null;
  qrY?: number | null;
  qrSide?: string;
  qrSize?: number;
  fields: Record<string, string>;
  elements?: DesignState["elements"];
};

/** Any stored design snapshot (cart item, order item, saved design) -> renderable state. */
export function toDesignState(snapshot: Partial<OrderDesignSnapshot>): DesignState {
  const shape = (snapshot.shape as DesignState["shape"]) || "card";
  const safeMode = snapshot.mode === "upload" || snapshot.mode === "custom" ? snapshot.mode : "info";
  const rawFields = snapshot.fields && typeof snapshot.fields === "object" ? snapshot.fields : {};
  const rawElements = Array.isArray(snapshot.elements) ? snapshot.elements : [];
  return {
    mode: safeMode,
    shape,
    frontBg: snapshot.frontBg || "#0b0f19",
    backBg: snapshot.backBg || "#0b0f19",
    accentColor: snapshot.accentColor || "#F66A2D",
    textColor: snapshot.textColor || "#ffffff",
    logoUrl: snapshot.logoUrl || null,
    frontImage: snapshot.frontImage || null,
    backImage: snapshot.backImage || null,
    ...normalizeQr(snapshot, shape),
    fields: { ...emptyFields, ...rawFields },
    elements: rawElements as DesignState["elements"],
  };
}

export default function OrderDesignPreview({ snapshot }: { snapshot: OrderDesignSnapshot }) {
  const design = toDesignState(snapshot);

  return (
    <div className={`grid gap-3 mt-3 ${design.shape === "card" ? "grid-cols-2" : "grid-cols-1 max-w-[180px]"}`}>
      <div>
        <p className="text-xs text-[var(--ink-soft)] mb-1">Предна страна</p>
        <CardFrontPreview design={design} />
      </div>
      {design.shape === "card" && (
        <div>
          <p className="text-xs text-[var(--ink-soft)] mb-1">Задна страна</p>
          <CardBackPreview design={design} />
        </div>
      )}
    </div>
  );
}
