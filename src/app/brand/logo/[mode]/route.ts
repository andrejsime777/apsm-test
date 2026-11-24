import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { UPLOAD_DIR, MIME_BY_EXT } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EXTS = ["webp", "png", "svg", "jpg", "avif"];

/** Public logo endpoint: custom upload for the requested theme, then the original site logo fallback. */
export async function GET(_req: Request, { params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode !== "light" && mode !== "dark") return new NextResponse("Not found", { status: 404 });

  for (const ext of EXTS) {
    const full = path.join(UPLOAD_DIR, "brand", `logo-${mode}.${ext}`);
    try {
      const data = await fs.readFile(full);
      return new NextResponse(new Uint8Array(data), {
        headers: {
          "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream",
          "Content-Length": String(data.length),
          "Cache-Control": "no-store, max-age=0",
          "X-Logo-Source": "custom",
        },
      });
    } catch {
      // try next extension
    }
  }

  try {
    const fallback = await fs.readFile(path.join(process.cwd(), "public", "images", "logo.svg"));
    return new NextResponse(new Uint8Array(fallback), {
      headers: {
        "Content-Type": "image/svg+xml",
        "Cache-Control": "no-store, max-age=0",
        "X-Logo-Source": "fallback",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
