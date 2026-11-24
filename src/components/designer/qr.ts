import QRCode from "qrcode";

/** Where every QR code (placeholder + print) points. */
export const QR_URL = "https://aps-m.net/";

/** Selection id for the QR element (can't collide with element ids "el-…"). */
export const QR_ID = "__qr__";

export const QR_MIN = 10; // % of surface width
export const QR_MAX = 45;
export const QR_DEFAULT_SIZE = 22;

/** Snap grid: square cells of 5% of the surface width. */
export const GRID = 5;

/** Tile styling, shared by the live preview and the print renderer. */
export const QR_BORDER = 0.55; // % of surface width (≈2.5px on the 448px designer)
export const QR_RADIUS = 0.14; // fraction of tile size
export const QR_PAD = 0.08; // quiet zone, fraction of tile size

export type QrSide = "front" | "back" | "both" | "none";
export const QR_SIDES: QrSide[] = ["front", "back", "both", "none"];

/** Top-left corner in % of surface width / height, size in % of surface width. */
export type QrBox = { qrX: number; qrY: number; qrSize: number };

/** width / height of each product surface. */
export function shapeAspect(shape?: string | null) {
  switch (shape) {
    case "circle":
    case "square":
    case "rounded":
      return 1;
    case "stand":
      return 3 / 4;
    default:
      return 85.6 / 53.98;
  }
}

/** Keep the QR fully inside the surface and within size limits. */
export function clampQr(box: QrBox, shape?: string | null): QrBox {
  const a = shapeAspect(shape);
  const s = Math.min(QR_MAX, 100 / a, Math.max(QR_MIN, box.qrSize));
  return {
    qrSize: s,
    qrX: Math.min(100 - s, Math.max(0, box.qrX)),
    qrY: Math.min(100 - s * a, Math.max(0, box.qrY)),
  };
}

export const snapValue = (v: number, step: number) => Math.round(v / step) * step;

/** Snap the QR's top-left corner and size to the grid so its edges sit on grid lines. */
export function snapQr(box: QrBox, shape?: string | null): QrBox {
  const a = shapeAspect(shape);
  return clampQr(
    {
      qrX: snapValue(box.qrX, GRID),
      qrY: snapValue(box.qrY, GRID * a),
      qrSize: Math.max(QR_MIN, snapValue(box.qrSize, GRID)),
    },
    shape,
  );
}

/** Snap an element's center point (x/y in % of width/height). */
export function snapPoint(x: number, y: number, shape?: string | null) {
  const a = shapeAspect(shape);
  const clamp = (v: number) => Math.min(100, Math.max(0, v));
  return { x: clamp(snapValue(x, GRID)), y: clamp(snapValue(y, GRID * a)) };
}

/** Older designs stored one of 5 fixed spots — convert them to a free position. */
export function legacyQrBox(position: string | null | undefined, size: number, shape?: string | null): QrBox {
  const a = shapeAspect(shape);
  const inset = 6;
  const h = size * a;
  const left = inset;
  const right = 100 - inset - size;
  const top = inset * a;
  const bottom = 100 - inset * a - h;
  const pick = (qrX: number, qrY: number) => clampQr({ qrX, qrY, qrSize: size }, shape);
  switch (position) {
    case "top-left":
      return pick(left, top);
    case "top-right":
      return pick(right, top);
    case "bottom-left":
      return pick(left, bottom);
    case "center":
      return pick(50 - size / 2, 50 - h / 2);
    default:
      return pick(right, bottom);
  }
}

type QrSource = {
  qrX?: number | null;
  qrY?: number | null;
  qrSize?: number | null;
  qrSide?: string | null;
  qrPosition?: string | null;
};

/** Read QR settings from any saved design/snapshot (new or legacy format). */
export function normalizeQr(src: QrSource, shape?: string | null): QrBox & { qrSide: QrSide } {
  const size = typeof src.qrSize === "number" && Number.isFinite(src.qrSize) ? src.qrSize : QR_DEFAULT_SIZE;
  const box =
    typeof src.qrX === "number" && typeof src.qrY === "number"
      ? clampQr({ qrX: src.qrX, qrY: src.qrY, qrSize: size }, shape)
      : legacyQrBox(src.qrPosition, size, shape);
  const qrSide = QR_SIDES.includes(src.qrSide as QrSide) ? (src.qrSide as QrSide) : "front";
  return { ...box, qrSide };
}

function luminance(hex: string) {
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

const INK = "#272829";
const INK_L = 0.0213;

/** True when white contrasts better with this color than the brand ink does. */
export function isDarkColor(color: string) {
  const m = color.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return true;
  const hex = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  const L = luminance(hex);
  return 1.05 / (L + 0.05) > (L + 0.05) / (INK_L + 0.05);
}

/**
 * QR colors inverted against the surface: light code on dark backgrounds,
 * dark code on light ones. The tile is filled with the surface color so the
 * code stays scannable even over an uploaded photo.
 */
export function qrColors(bg: string, metal = false) {
  if (metal) return { fg: INK, fill: "transparent" };
  const dark = isDarkColor(bg);
  return { fg: dark ? "#ffffff" : INK, fill: bg };
}

let cached: { size: number; path: string; cells: Array<[number, number]> } | null = null;

/** QR module matrix for QR_URL (computed once). */
export function qrMatrix() {
  if (cached) return cached;
  const qr = QRCode.create(QR_URL, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const cells: Array<[number, number]> = [];
  let path = "";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (qr.modules.get(r, c)) {
        cells.push([c, r]);
        path += `M${c} ${r}h1v1h-1z`;
      }
    }
  }
  cached = { size, path, cells };
  return cached;
}
