"use client";

import JSZip from "jszip";
import { BASE_W, type DesignState, qrVisibleOn } from "@/components/designer/CardPreview";
import { QR_BORDER, QR_PAD, QR_RADIUS, QR_URL, qrColors, qrMatrix } from "@/components/designer/qr";

/** Output pixel size per shape (roughly 300dpi print). */
function canvasSize(shape: string) {
  switch (shape) {
    case "circle":
    case "square":
    case "rounded":
      return { w: 900, h: 900 };
    case "stand":
      return { w: 900, h: 1200 };
    default:
      return { w: 1012, h: 638 }; // 85.6 x 54 mm
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const r = Math.max(w / img.width, h / img.height);
  const nw = img.width * r;
  const nh = img.height * r;
  ctx.drawImage(img, (w - nw) / 2, (h - nh) / 2, nw, nh);
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Same tile as the live preview: inverted colors, border, rounded corners, QR → aps-m.net. */
function drawQr(ctx: CanvasRenderingContext2D, design: DesignState, side: "front" | "back", w: number, h: number) {
  const size = (design.qrSize / 100) * w;
  const x = (design.qrX / 100) * w;
  const y = (design.qrY / 100) * h;
  const { fg, fill } = qrColors(side === "front" ? design.frontBg : design.backBg);
  const bw = Math.max(1, (QR_BORDER / 100) * w);

  roundedRect(ctx, x + bw / 2, y + bw / 2, size - bw, size - bw, QR_RADIUS * size - bw / 2);
  if (fill !== "transparent") {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.lineWidth = bw;
  ctx.strokeStyle = fg;
  ctx.stroke();

  const { size: n, cells } = qrMatrix();
  const pad = QR_PAD * size;
  const content = size - 2 * bw - 2 * pad;
  const cell = content / n;
  const ox = x + bw + pad;
  const oy = y + bw + pad;
  const modules = new Path2D();
  for (const [c, r] of cells) modules.rect(ox + c * cell, oy + r * cell, cell, cell);
  ctx.fillStyle = fg;
  ctx.fill(modules);
}

export async function renderDesignSide(
  design: DesignState,
  side: "front" | "back",
  opts: { includeQr?: boolean } = {},
): Promise<Blob> {
  const includeQr = opts.includeQr !== false;
  const shape = design.shape || "card";
  const { w, h } = canvasSize(shape);
  const scale = w / BASE_W; // element sizes were authored against BASE_W

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  ctx.save();
  if (shape === "circle") {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
    ctx.clip();
  }

  // Background
  ctx.fillStyle = side === "front" ? design.frontBg : design.backBg;
  ctx.fillRect(0, 0, w, h);

  const bgImage = side === "front" ? design.frontImage : design.backImage;
  if (design.mode === "upload" && bgImage) {
    try {
      drawCover(ctx, await loadImage(bgImage), w, h);
    } catch {
      /* keep solid background */
    }
  }

  // Info-mode auto layout
  if (design.mode === "info") {
    const pad = 0.07 * w;
    ctx.fillStyle = design.textColor;
    ctx.textBaseline = "alphabetic";
    if (side === "front") {
      if (design.logoUrl) {
        try {
          const logo = await loadImage(design.logoUrl);
          const lh = 0.16 * w;
          const lw = (logo.width / logo.height) * lh;
          ctx.drawImage(logo, pad, pad, lw, lh);
        } catch {
          /* ignore */
        }
      }
      ctx.font = `800 ${30 * scale}px Manrope, sans-serif`;
      ctx.fillText(design.fields.fullName || "Име Презиме", pad, h - pad - 34 * scale);
      ctx.font = `500 ${15 * scale}px Inter, sans-serif`;
      ctx.globalAlpha = 0.8;
      ctx.fillText(design.fields.position || "Позиција / Компанија", pad, h - pad - 14 * scale);
      ctx.globalAlpha = 1;
      ctx.fillStyle = design.accentColor;
      ctx.fillRect(pad, h - pad - 6 * scale, 0.18 * w, 5 * scale);
    } else {
      ctx.font = `500 ${13 * scale}px Inter, sans-serif`;
      ctx.globalAlpha = 0.9;
      let y = pad + 16 * scale;
      for (const v of [design.fields.phone, design.fields.email, design.fields.website]) {
        if (v) {
          ctx.fillText(v, pad, y);
          y += 18 * scale;
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  // Custom elements
  for (const el of (design.elements || []).filter((e) => e.side === side)) {
    const cx = (el.x / 100) * w;
    const cy = (el.y / 100) * h;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((el.rotation * Math.PI) / 180);
    if (el.type === "photo") {
      try {
        const img = await loadImage(el.content);
        const pw = (el.width / 100) * w;
        const ph = (img.height / img.width) * pw;
        ctx.drawImage(img, -pw / 2, -ph / 2, pw, ph);
      } catch {
        /* ignore */
      }
    } else if (el.type === "text" && el.textLayout === "circle") {
      // Print equivalent of the live SVG textPath: characters follow a circle
      // around the element's center, useful for sticker margins / logos.
      const fs = el.fontSize * scale;
      const radius = ((el.textRadius ?? 38) / 100) * w;
      ctx.font = `700 ${fs}px Manrope, sans-serif`;
      ctx.fillStyle = el.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const chars = Array.from(el.content || "");
      const total = chars.reduce((sum, char) => sum + ctx.measureText(char).width, 0);
      let angle = -(total / radius) / 2;
      for (const char of chars) {
        const advance = ctx.measureText(char).width;
        angle += (advance / radius) / 2;
        ctx.save();
        ctx.rotate(angle);
        ctx.fillText(char, 0, -radius);
        ctx.restore();
        angle += (advance / radius) / 2;
      }
    } else {
      const fs = (el.type === "sticker" ? Math.max(el.fontSize, 24) : el.fontSize) * scale;
      ctx.font =
        el.type === "sticker"
          ? `${fs}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
          : `700 ${fs}px Manrope, sans-serif`;
      ctx.fillStyle = el.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(el.content, 0, 0);
    }
    ctx.restore();
  }

  // QR
  if (includeQr && qrVisibleOn(design, side)) drawQr(ctx, design, side, w, h);

  ctx.restore();

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
  );
}

export async function downloadDesignZip(
  design: DesignState,
  fileBase: string,
  opts: { includeQr?: boolean } = {},
) {
  const zip = new JSZip();
  const isCard = (design.shape || "card") === "card";
  const suffix = opts.includeQr === false ? "-bez-qr" : "";

  zip.file(`${fileBase}-predna${suffix}.png`, await renderDesignSide(design, "front", opts));
  if (isCard) {
    zip.file(`${fileBase}-zadna${suffix}.png`, await renderDesignSide(design, "back", opts));
  }
  zip.file(
    "specifikacija.json",
    JSON.stringify(
      {
        generirano: new Date().toISOString(),
        forma: design.shape || "card",
        режим: design.mode,
        qr: {
          линк: QR_URL,
          страна: design.qrSide,
          позиција: { x: `${design.qrX.toFixed(1)}% од ширина`, y: `${design.qrY.toFixed(1)}% од висина` },
          големина: `${design.qrSize.toFixed(1)}% од ширина`,
          вклучен: opts.includeQr !== false,
        },
        полиња: design.fields,
        елементи: design.elements?.length ?? 0,
      },
      null,
      2,
    ),
  );

  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileBase}${suffix}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
