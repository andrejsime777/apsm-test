import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { transliterate } from "@/lib/format";

/** Project-root folder for user uploads. Served via /uploads/[...path]. */
export const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const MANIFEST = path.join(UPLOAD_DIR, "_manifest.json");

export type UploadEntry = {
  name: string; // stored filename (unique)
  originalName: string;
  size: number;
  type: string;
  uploadedAt: string;
  note: string;
};

export const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  svg: "image/svg+xml",
  avif: "image/avif",
  ico: "image/x-icon",
  pdf: "application/pdf",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  zip: "application/zip",
  json: "application/json",
  txt: "text/plain; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  ai: "application/postscript",
  eps: "application/postscript",
  psd: "image/vnd.adobe.photoshop",
};

export async function ensureDir() {
  await fsp.mkdir(UPLOAD_DIR, { recursive: true });
}

/**
 * Keep the original name readable but filesystem/URL safe.
 * Cyrillic is transliterated (слика.png -> slika.png) and the extension is always kept.
 */
export function sanitizeName(name: string) {
  const base = path.basename(name);
  const rawExt = path.extname(base);
  const ext = rawExt.toLowerCase().replace(/[^a-z0-9.]/g, "");
  const stem = transliterate(base.slice(0, base.length - rawExt.length)).normalize("NFKD");
  const cleaned = stem
    .replace(/[^\w\-() ]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "");
  return `${cleaned || `file-${Date.now()}`}${ext}`;
}

export function uniqueName(name: string) {
  const ext = path.extname(name);
  const stem = name.slice(0, name.length - ext.length);
  let candidate = name;
  let i = 1;
  while (fs.existsSync(path.join(UPLOAD_DIR, candidate))) {
    candidate = `${stem}-${i++}${ext}`;
  }
  return candidate;
}

export async function readManifest(): Promise<UploadEntry[]> {
  try {
    const raw = await fsp.readFile(MANIFEST, "utf8");
    const list = JSON.parse(raw) as UploadEntry[];
    // drop entries whose file was removed from disk
    return list.filter((e) => fs.existsSync(path.join(UPLOAD_DIR, e.name)));
  } catch {
    return [];
  }
}

export async function writeManifest(list: UploadEntry[]) {
  await ensureDir();
  await fsp.writeFile(MANIFEST, JSON.stringify(list, null, 2), "utf8");
}

/** Resolve a path inside UPLOAD_DIR, refusing traversal outside it. */
export function safeResolve(rel: string) {
  const full = path.resolve(UPLOAD_DIR, rel);
  if (!full.startsWith(UPLOAD_DIR + path.sep)) return null;
  return full;
}
