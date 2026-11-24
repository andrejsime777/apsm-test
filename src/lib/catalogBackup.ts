import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";

/**
 * The preview database can be recreated empty when the sandbox restarts, but the
 * project folder (incl. /uploads) persists. So every admin product change also
 * writes the full catalog here, and an empty database is restored from it.
 * Underscore prefix = never served by the /uploads route.
 */
export const CATALOG_FILE = path.join(process.cwd(), "uploads", "_catalog.json");

type ProductRow = typeof products.$inferSelect;

export async function backupCatalog() {
  try {
    const rows = await db.select().from(products).orderBy(asc(products.sortOrder), asc(products.id));
    await fsp.mkdir(path.dirname(CATALOG_FILE), { recursive: true });
    const tmp = `${CATALOG_FILE}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify({ savedAt: new Date().toISOString(), products: rows }, null, 2), "utf8");
    await fsp.rename(tmp, CATALOG_FILE); // atomic swap — never a half-written backup
  } catch (err) {
    console.error("[catalog] backup failed:", err);
  }
}

/** Rows ready to insert (no ids, dates revived), or null if there is no usable backup. */
export function readCatalogBackup(): Array<Omit<ProductRow, "id">> | null {
  try {
    if (!fs.existsSync(CATALOG_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(CATALOG_FILE, "utf8")) as { products?: ProductRow[] };
    if (!Array.isArray(parsed.products) || parsed.products.length === 0) return null;
    return parsed.products.map(({ id: _id, createdAt, updatedAt, ...rest }) => ({
      ...rest,
      createdAt: new Date(createdAt),
      updatedAt: new Date(updatedAt),
    }));
  } catch (err) {
    console.error("[catalog] backup unreadable:", err);
    return null;
  }
}
