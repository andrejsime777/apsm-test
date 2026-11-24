"use client";

import type { CSSProperties } from "react";
import Icon from "../Icon";
import {
  QR_ID,
  QR_PAD,
  QR_RADIUS,
  clampQr,
  isDarkColor,
  qrColors,
  qrMatrix,
  shapeAspect,
  snapPoint,
  snapQr,
  type QrBox,
  type QrSide,
} from "./qr";

export type { QrSide, QrBox } from "./qr";

export type SurfaceShape = "card" | "circle" | "square" | "rounded" | "stand";

/**
 * All element sizes are authored against this virtual width. The preview uses
 * container query units so a design looks IDENTICAL at any rendered size.
 */
export const BASE_W = 600;
export const cq = (px: number) => `${(px / BASE_W) * 100}cqw`;

/**
 * Real-world card corner: ISO/IEC 7810 ID-1 is 85.60 × 53.98 mm with a 3.18 mm radius,
 * as % of the element's own width / height — true to the physical card at any size.
 */
export const CARD_RADIUS = "3.715% / 5.891%";

export function shapeStyle(shape: SurfaceShape): CSSProperties {
  switch (shape) {
    case "circle":
      return { aspectRatio: "1 / 1", borderRadius: "50%" };
    case "square":
      return { aspectRatio: "1 / 1", borderRadius: "3%" };
    case "rounded":
      return { aspectRatio: "1 / 1", borderRadius: "14%" };
    case "stand":
      return { aspectRatio: "3 / 4", borderRadius: "2.5% / 1.875%" };
    default:
      return { aspectRatio: "85.6 / 53.98", borderRadius: CARD_RADIUS };
  }
}

export const shapeOptions: Array<{ id: SurfaceShape; label: string }> = [
  { id: "circle", label: "Круг" },
  { id: "square", label: "Квадрат" },
  { id: "rounded", label: "Заоблен" },
];

export type DesignElementType = {
  id: string;
  type: "text" | "sticker" | "photo";
  side: "front" | "back";
  content: string;
  x: number;
  y: number;
  width: number;
  rotation: number;
  color: string;
  fontSize: number;
  textLayout?: "straight" | "circle";
  textRadius?: number;
};

export type DesignState = {
  mode: "info" | "upload" | "custom";
  shape: SurfaceShape;
  frontBg: string;
  backBg: string;
  accentColor: string;
  textColor: string;
  logoUrl: string | null;
  frontImage: string | null;
  backImage: string | null;
  /** QR top-left in % of surface width / height; size in % of width. */
  qrX: number;
  qrY: number;
  qrSize: number;
  qrSide: QrSide;
  fields: {
    fullName: string;
    position: string;
    company: string;
    phone: string;
    email: string;
    website: string;
    instagram: string;
    facebook: string;
    tiktok: string;
    whatsapp: string;
    viber: string;
  };
  elements: DesignElementType[];
};

const socialKeys: Array<keyof DesignState["fields"]> = ["instagram", "facebook", "tiktok", "whatsapp", "viber"];

export function qrVisibleOn(design: Pick<DesignState, "qrSide">, side: "front" | "back") {
  const s = design.qrSide || "front";
  return s === "both" || s === side;
}

type PreviewProps = {
  design: DesignState;
  metal?: boolean;
  /** Text / sticker / photo elements can be dragged. */
  editable?: boolean;
  /** The QR element can be dragged and resized. */
  qrEditable?: boolean;
  snap?: boolean;
  selectedId?: string | null;
  onSelectElement?: (id: string) => void;
  onMoveElement?: (id: string, x: number, y: number) => void;
  onQrChange?: (box: QrBox) => void;
};

type InteractionProps = Omit<PreviewProps, "design" | "metal">;

/* ------------------------------------------------------------------ QR */

function QrTile({
  design,
  side,
  metal,
  qrEditable,
  snap,
  selectedId,
  onSelectElement,
  onQrChange,
}: InteractionProps & { design: DesignState; side: "front" | "back"; metal?: boolean }) {
  const bg = side === "front" ? design.frontBg : design.backBg;
  const { fg, fill } = qrColors(bg, metal);
  const { size, path } = qrMatrix();
  const a = shapeAspect(design.shape);
  const selected = selectedId === QR_ID;

  function startDrag(e: React.PointerEvent, mode: "move" | "resize") {
    if (!qrEditable) return;
    e.preventDefault();
    e.stopPropagation();
    onSelectElement?.(QR_ID);
    if (!onQrChange) return;
    const surface = (e.currentTarget as HTMLElement).closest("[data-surface]") as HTMLElement | null;
    if (!surface) return;
    const rect = surface.getBoundingClientRect();
    const sx = e.clientX;
    const sy = e.clientY;
    const start: QrBox = { qrX: design.qrX, qrY: design.qrY, qrSize: design.qrSize };

    const onMove = (ev: PointerEvent) => {
      const dx = ((ev.clientX - sx) / rect.width) * 100; // % of width
      const dy = ((ev.clientY - sy) / rect.height) * 100; // % of height
      const next: QrBox =
        mode === "move"
          ? { ...start, qrX: start.qrX + dx, qrY: start.qrY + dy }
          : // corner handle, anchored top-left: grow along the diagonal (dy converted to width-%)
            { ...start, qrSize: start.qrSize + (dx + dy / a) / 2 };
      onQrChange(snap ? snapQr(next, design.shape) : clampQr(next, design.shape));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <div
      data-qr
      onPointerDown={(e) => startDrag(e, "move")}
      style={{
        position: "absolute",
        left: `${design.qrX}%`,
        top: `${design.qrY}%`,
        width: `${design.qrSize}%`,
        aspectRatio: "1 / 1",
        cursor: qrEditable ? "grab" : "default",
        touchAction: "none",
        userSelect: "none",
        outline: selected && qrEditable ? "0.4cqw dashed var(--primary)" : "none",
        outlineOffset: "0.8cqw",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          border: `clamp(1px, 0.55cqw, 3px) solid ${fg}`,
          borderRadius: `${QR_RADIUS * 100}%`,
          background: fill,
          padding: `${QR_PAD * 100}%`,
        }}
      >
        <svg viewBox={`0 0 ${size} ${size}`} width="100%" height="100%" shapeRendering="crispEdges" style={{ display: "block" }} aria-label="QR код">
          <path d={path} fill={fg} />
        </svg>
      </div>

      {qrEditable && (
        <span
          role="slider"
          aria-label="Големина на QR"
          aria-valuenow={Math.round(design.qrSize)}
          onPointerDown={(e) => startDrag(e, "resize")}
          style={{
            position: "absolute",
            right: "-1.6cqw",
            bottom: "-1.6cqw",
            width: "3.2cqw",
            height: "3.2cqw",
            minWidth: 14,
            minHeight: 14,
            borderRadius: "50%",
            background: "var(--primary)",
            border: "2px solid #fff",
            boxShadow: "0 1px 4px rgba(0,0,0,0.35)",
            cursor: "nwse-resize",
            touchAction: "none",
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------ elements */

function ElementView({
  el,
  shape,
  editable,
  snap,
  selected,
  onSelect,
  onMove,
}: {
  el: DesignElementType;
  shape: SurfaceShape;
  editable?: boolean;
  snap?: boolean;
  selected?: boolean;
  onSelect?: (id: string) => void;
  onMove?: (id: string, x: number, y: number) => void;
}) {
  const handlePointerDown = (e: React.PointerEvent) => {
    if (!editable) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect?.(el.id);
    const surface = (e.currentTarget as HTMLElement).closest("[data-surface]") as HTMLElement | null;
    if (!surface || !onMove) return;
    const rect = surface.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = el.x;
    const origY = el.y;
    const clamp = (v: number) => Math.min(100, Math.max(0, v));
    const onPointerMove = (ev: PointerEvent) => {
      const x = clamp(origX + ((ev.clientX - startX) / rect.width) * 100);
      const y = clamp(origY + ((ev.clientY - startY) / rect.height) * 100);
      if (snap) {
        const p = snapPoint(x, y, shape);
        onMove(el.id, p.x, p.y);
      } else {
        onMove(el.id, x, y);
      }
    };
    const onPointerUp = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  return (
    <div
      style={{
        position: "absolute",
        left: `${el.x}%`,
        top: `${el.y}%`,
        width: el.type === "photo" ? `${el.width}%` : "max-content",
        transform: `translate(-50%,-50%) rotate(${el.rotation}deg)`,
        transformOrigin: "center center",
        cursor: editable ? "grab" : "default",
        outline: selected ? "0.4cqw dashed var(--primary)" : "none",
        outlineOffset: "0.8cqw",
        touchAction: "none",
        userSelect: "none",
      }}
      onPointerDown={handlePointerDown}
    >
      {el.type === "text" && (el.textLayout === "circle" ? (
        <svg
          viewBox="0 0 100 100"
          aria-label="Кружен текст"
          style={{ width: `${Math.max(28, el.width)}%`, aspectRatio: "1 / 1", overflow: "visible", display: "block" }}
        >
          <defs>
            <path id={`circle-text-${el.id}`} d={`M 50,50 m -${el.textRadius ?? 38},0 a ${el.textRadius ?? 38},${el.textRadius ?? 38} 0 1,1 ${(el.textRadius ?? 38) * 2},0 a ${el.textRadius ?? 38},${el.textRadius ?? 38} 0 1,1 -${(el.textRadius ?? 38) * 2},0`} />
          </defs>
          <text fill={el.color} fontSize={Math.max(5, Math.min(16, el.fontSize / 3))} fontWeight="700" fontFamily="var(--font-heading)" letterSpacing="0.7">
            <textPath href={`#circle-text-${el.id}`} startOffset="0%">{el.content}</textPath>
          </text>
        </svg>
      ) : (
        <span
          style={{
            color: el.color,
            fontSize: cq(el.fontSize),
            fontWeight: 700,
            fontFamily: "var(--font-heading)",
            whiteSpace: "pre",
            lineHeight: 1.2,
            display: "block",
          }}
        >
          {el.content}
        </span>
      ))}
      {el.type === "sticker" && (
        <span style={{ fontSize: cq(Math.max(el.fontSize, 24)), lineHeight: 1, display: "block" }}>{el.content}</span>
      )}
      {el.type === "photo" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={el.content}
          alt=""
          draggable={false}
          style={{ width: "100%", display: "block", borderRadius: "1cqw", pointerEvents: "none" }}
        />
      )}
    </div>
  );
}

function ElementsLayer({ design, side, ...rest }: InteractionProps & { design: DesignState; side: "front" | "back" }) {
  return (
    <>
      {design.elements
        .filter((el) => el.side === side)
        .map((el) => (
          <ElementView
            key={el.id}
            el={el}
            shape={design.shape || "card"}
            editable={rest.editable}
            snap={rest.snap}
            selected={rest.selectedId === el.id}
            onSelect={rest.onSelectElement}
            onMove={rest.onMoveElement}
          />
        ))}
    </>
  );
}

/* ------------------------------------------------------------- surface */

function Surface({
  design,
  metal,
  side,
  showGrid,
  children,
}: {
  design: DesignState;
  metal?: boolean;
  side: "front" | "back";
  showGrid?: boolean;
  children: React.ReactNode;
}) {
  const bg = side === "front" ? design.frontBg : design.backBg;
  const gridLine = metal || !isDarkColor(bg) ? "rgba(39,40,41,0.16)" : "rgba(255,255,255,0.2)";
  return (
    <div
      data-surface
      className="relative w-full overflow-hidden"
      style={{
        ...shapeStyle(design.shape || "card"),
        containerType: "size",
        background: metal
          ? side === "front"
            ? "linear-gradient(135deg,#c9ccd1,#8b8f96 45%,#c9ccd1)"
            : "linear-gradient(135deg,#8b8f96,#c9ccd1 55%,#8b8f96)"
          : bg,
        color: design.textColor,
        // Visible silhouette in both themes: 1px theme ring + soft top sheen + drop shadow.
        // (A plain dark shadow is invisible when a dark card sits on the dark page.)
        boxShadow:
          "0 0 0 1px var(--card-ring), inset 0 1px 0 rgba(255,255,255,0.08), 0 18px 44px var(--card-shadow)",
      }}
    >
      {children}
      {showGrid && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage: `linear-gradient(to right, ${gridLine} 1px, transparent 1px), linear-gradient(to bottom, ${gridLine} 1px, transparent 1px)`,
            backgroundSize: "5cqw 5cqw",
          }}
        />
      )}
    </div>
  );
}

function SideBody({
  design,
  side,
  metal,
  rest,
}: {
  design: DesignState;
  side: "front" | "back";
  metal?: boolean;
  rest: InteractionProps;
}) {
  const image = side === "front" ? design.frontImage : design.backImage;
  const activeSocials = socialKeys.filter((k) => design.fields[k]);
  const qr = qrVisibleOn(design, side) ? <QrTile {...rest} design={design} side={side} metal={metal} /> : null;

  if (design.mode === "upload") {
    return (
      <>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-center opacity-60" style={{ fontSize: cq(16), padding: "6cqw" }}>
            Нема прикачена слика за оваа страна
          </div>
        )}
        <ElementsLayer {...rest} design={design} side={side} />
        {qr}
      </>
    );
  }

  if (design.mode === "custom") {
    return (
      <>
        <ElementsLayer {...rest} design={design} side={side} />
        {qr}
      </>
    );
  }

  if (side === "front") {
    return (
      <>
        <div className="flex flex-col justify-between h-full" style={{ padding: "7cqw" }}>
          <div className="flex items-start justify-between">
            {design.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={design.logoUrl} alt="" style={{ maxHeight: "16cqw", maxWidth: "40%", objectFit: "contain" }} />
            ) : (
              <span style={{ fontSize: cq(11), letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.7 }}>Вашето лого</span>
            )}
            <Icon name="tap" size={0} style={{ width: "7cqw", height: "7cqw", color: design.accentColor }} />
          </div>
          <div>
            <p style={{ fontSize: cq(30), fontWeight: 800, fontFamily: "var(--font-heading)", lineHeight: 1.1 }}>
              {design.fields.fullName || "Име Презиме"}
            </p>
            <p style={{ fontSize: cq(15), opacity: 0.8, marginTop: "1cqw" }}>{design.fields.position || "Позиција / Компанија"}</p>
            <div style={{ marginTop: "3cqw", height: "0.8cqw", width: "18%", borderRadius: 99, background: design.accentColor }} />
          </div>
        </div>
        {qr}
      </>
    );
  }

  return (
    <>
      <div style={{ padding: "7cqw", display: "flex", flexDirection: "column", gap: "1.2cqw", fontSize: cq(13), opacity: 0.9 }}>
        {design.fields.phone && <p>{design.fields.phone}</p>}
        {design.fields.email && <p>{design.fields.email}</p>}
        {design.fields.website && <p>{design.fields.website}</p>}
        {activeSocials.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "1.5cqw", marginTop: "2cqw" }}>
            {activeSocials.map((k) => (
              <span
                key={k}
                style={{
                  fontSize: cq(10),
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  padding: "1cqw 2cqw",
                  borderRadius: 99,
                  background: "rgba(255,255,255,0.15)",
                }}
              >
                {k}
              </span>
            ))}
          </div>
        )}
      </div>
      {qr}
    </>
  );
}

export function CardFrontPreview({ design, metal = false, ...rest }: PreviewProps) {
  const isStand = design.shape === "stand";
  return (
    <div className="relative flex justify-center w-full">
      <div style={{ width: "100%", maxWidth: "100%" }}>
        <Surface design={design} metal={metal} side="front" showGrid={rest.snap && (rest.editable || rest.qrEditable)}>
          <SideBody design={design} side="front" metal={metal} rest={rest} />
        </Surface>
        {isStand && (
          <div className="flex flex-col items-center" aria-hidden>
            <div style={{ width: "22%", height: 12, background: "#3a3b3d" }} />
            <div style={{ width: "60%", height: 10, borderRadius: 8, background: "#272829" }} />
          </div>
        )}
      </div>
    </div>
  );
}

export function CardBackPreview({ design, metal = false, ...rest }: PreviewProps) {
  return (
    <div className="relative flex justify-center w-full">
      <div style={{ width: "100%", maxWidth: "100%" }}>
        <Surface design={design} metal={metal} side="back" showGrid={rest.snap && (rest.editable || rest.qrEditable)}>
          <SideBody design={design} side="back" metal={metal} rest={rest} />
        </Surface>
      </div>
    </div>
  );
}
