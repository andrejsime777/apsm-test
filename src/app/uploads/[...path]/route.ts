import { NextResponse } from "next/server";
import fsp from "fs/promises";
import path from "path";
import { MIME_BY_EXT, safeResolve } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Serves uploaded files byte-for-byte (works for files added after build). */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await params;
  const rel = parts.map(decodeURIComponent).join("/");
  if (rel.split("/").some((p) => p.startsWith("_"))) {
    return new NextResponse("Not found", { status: 404 });
  }
  const full = safeResolve(rel);
  if (!full) return new NextResponse("Not found", { status: 404 });

  try {
    const data = await fsp.readFile(full);
    const ext = path.extname(full).slice(1).toLowerCase();
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream",
        "Content-Length": String(data.length),
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
