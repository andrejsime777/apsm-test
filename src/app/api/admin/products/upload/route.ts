import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { requireAdmin } from "@/lib/productAdmin";
import { UPLOAD_DIR, sanitizeName } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DIR = path.join(UPLOAD_DIR, "products");
const MAX_BYTES = 20 * 1024 * 1024;
const IMAGE_EXT = /\.(png|webp|jpe?g|gif|avif|svg)$/i;

function unique(name: string) {
  const ext = path.extname(name);
  const stem = name.slice(0, name.length - ext.length);
  let candidate = name;
  let i = 1;
  while (fs.existsSync(path.join(DIR, candidate))) candidate = `${stem}-${i++}${ext}`;
  return candidate;
}

/** Product images — saved byte-for-byte, served via /uploads/products/<file>. */
export async function POST(req: NextRequest) {
  const { denied } = await requireAdmin();
  if (denied) return denied;

  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (files.length === 0) return NextResponse.json({ error: "Нема датотеки" }, { status: 400 });

  await fsp.mkdir(DIR, { recursive: true });
  const urls: string[] = [];
  const rejected: Array<{ name: string; reason: string }> = [];

  for (const file of files) {
    if (!file.type.startsWith("image/") && !IMAGE_EXT.test(file.name)) {
      rejected.push({ name: file.name, reason: "не е слика" });
      continue;
    }
    if (file.size > MAX_BYTES) {
      rejected.push({ name: file.name, reason: "поголема од 20MB" });
      continue;
    }
    const name = unique(sanitizeName(file.name));
    await fsp.writeFile(path.join(DIR, name), Buffer.from(await file.arrayBuffer()));
    urls.push(`/uploads/products/${encodeURIComponent(name)}`);
  }

  return NextResponse.json({ urls, rejected });
}
