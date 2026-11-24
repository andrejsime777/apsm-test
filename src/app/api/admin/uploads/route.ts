import { NextRequest, NextResponse } from "next/server";
import fsp from "fs/promises";
import path from "path";
import { getSession } from "@/lib/auth";
import {
  UPLOAD_DIR,
  ensureDir,
  readManifest,
  writeManifest,
  sanitizeName,
  uniqueName,
  safeResolve,
  type UploadEntry,
} from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 100 * 1024 * 1024; // 100MB per file

async function requireAdmin() {
  const session = await getSession();
  return session && session.role === "admin" ? session : null;
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Забранет пристап" }, { status: 403 });
  const list = await readManifest();
  return NextResponse.json({ files: list.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)) });
}

/** Multi-file upload. Original bytes are written untouched. */
export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Забранет пристап" }, { status: 403 });

  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  const note = String(form.get("note") || "");
  if (files.length === 0) return NextResponse.json({ error: "Нема датотеки" }, { status: 400 });

  await ensureDir();
  const manifest = await readManifest();
  const saved: UploadEntry[] = [];
  const rejected: Array<{ name: string; reason: string }> = [];

  for (const file of files) {
    if (file.size > MAX_BYTES) {
      rejected.push({ name: file.name, reason: "поголема од 100MB" });
      continue;
    }
    const name = uniqueName(sanitizeName(file.name));
    const bytes = Buffer.from(await file.arrayBuffer());
    await fsp.writeFile(path.join(UPLOAD_DIR, name), bytes);
    const entry: UploadEntry = {
      name,
      originalName: file.name,
      size: bytes.length,
      type: file.type || "application/octet-stream",
      uploadedAt: new Date().toISOString(),
      note,
    };
    manifest.push(entry);
    saved.push(entry);
  }

  await writeManifest(manifest);
  return NextResponse.json({ saved, rejected });
}

/** Update the note for a file. */
export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Забранет пристап" }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { name?: string; note?: string } | null;
  if (!body?.name) return NextResponse.json({ error: "Недостасува име" }, { status: 400 });

  const manifest = await readManifest();
  const entry = manifest.find((e) => e.name === body.name);
  if (!entry) return NextResponse.json({ error: "Датотеката не постои" }, { status: 404 });
  entry.note = String(body.note ?? "");
  await writeManifest(manifest);
  return NextResponse.json({ file: entry });
}

export async function DELETE(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Забранет пристап" }, { status: 403 });
  const name = req.nextUrl.searchParams.get("name") || "";
  const full = safeResolve(name);
  if (!full || name.startsWith("_")) return NextResponse.json({ error: "Невалидно име" }, { status: 400 });

  await fsp.rm(full, { force: true });
  const manifest = (await readManifest()).filter((e) => e.name !== name);
  await writeManifest(manifest);
  return NextResponse.json({ ok: true });
}
