import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { requireAdmin } from "@/lib/productAdmin";
import { UPLOAD_DIR } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DIR = path.join(UPLOAD_DIR, "brand");
const EXT_BY_TYPE: Record<string, string> = {
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/jpeg": "jpg",
  "image/avif": "avif",
};
const EXTENSIONS = ["webp", "png", "svg", "jpg", "avif"];
const SLOTS = ["light", "dark"] as const;

type Slot = (typeof SLOTS)[number];

function find(slot: Slot) {
  for (const ext of EXTENSIONS) {
    const file = path.join(DIR, `logo-${slot}.${ext}`);
    if (fs.existsSync(file)) {
      const stat = fs.statSync(file);
      return { url: `/brand/logo/${slot}?v=${Math.round(stat.mtimeMs)}`, file: `logo-${slot}.${ext}`, bytes: stat.size };
    }
  }
  return null;
}

export async function GET() {
  const { denied } = await requireAdmin();
  if (denied) return denied;
  return NextResponse.json({ light: find("light"), dark: find("dark") });
}

export async function POST(req: NextRequest) {
  const { denied } = await requireAdmin();
  if (denied) return denied;

  const form = await req.formData();
  const slot = String(form.get("slot") || "") as Slot;
  const file = form.get("file");
  if (!SLOTS.includes(slot)) return NextResponse.json({ error: "Непознат тип на лого" }, { status: 400 });
  if (!(file instanceof File)) return NextResponse.json({ error: "Избери датотека" }, { status: 400 });

  const ext = EXT_BY_TYPE[file.type];
  if (!ext) return NextResponse.json({ error: "Дозволени се PNG, WebP, SVG, JPG и AVIF" }, { status: 400 });
  if (file.size > 12 * 1024 * 1024) return NextResponse.json({ error: "Логото е поголемо од 12MB" }, { status: 400 });

  await fsp.mkdir(DIR, { recursive: true });
  for (const oldExt of EXTENSIONS) await fsp.rm(path.join(DIR, `logo-${slot}.${oldExt}`), { force: true });

  // Original bytes only — no conversion, compression or re-encoding.
  const bytes = Buffer.from(await file.arrayBuffer());
  await fsp.writeFile(path.join(DIR, `logo-${slot}.${ext}`), bytes);

  return NextResponse.json({ ok: true, slot, asset: find(slot) });
}

export async function DELETE(req: NextRequest) {
  const { denied } = await requireAdmin();
  if (denied) return denied;
  const slot = req.nextUrl.searchParams.get("slot") as Slot;
  if (!SLOTS.includes(slot)) return NextResponse.json({ error: "Непознат тип на лого" }, { status: 400 });
  await fsp.mkdir(DIR, { recursive: true });
  for (const ext of EXTENSIONS) await fsp.rm(path.join(DIR, `logo-${slot}.${ext}`), { force: true });
  return NextResponse.json({ ok: true });
}
