import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { db } from "@/db";
import {
  clientSites,
  consents,
  contactMessages,
  designs,
  orderItems,
  orders,
  products,
  users,
} from "@/db/schema";
import { sql } from "drizzle-orm";
import { ident, isMysql } from "@/lib/dialect";

/**
 * Full-database persistence for the test/preview environment.
 *
 * The sandbox database can be wiped on restart, but the project folder
 * (including /uploads) survives. Every mutation API writes a JSON snapshot
 * of ALL tables here, and the seed restores from it instead of generating
 * fresh example data. Underscore prefix = never served by /uploads route.
 */
export const DB_FILE = path.join(process.cwd(), "uploads", "_db.json");

// Serialize concurrent backups so they never interleave / corrupt the file.
let chain: Promise<void> = Promise.resolve();

export async function backupDatabase(reason = "mutation") {
  const run = async () => {
    try {
      const [u, p, d, o, oi, cs, c, cm] = await Promise.all([
        db.select().from(users),
        db.select().from(products),
        db.select().from(designs),
        db.select().from(orders),
        db.select().from(orderItems),
        db.select().from(clientSites),
        db.select().from(consents),
        db.select().from(contactMessages),
      ]);
      // Never let a totally-empty DB clobber a good snapshot.
      if (u.length === 0 && p.length === 0 && d.length === 0 && o.length === 0) {
        const prev = readDbBackup();
        if (prev && (prev.tables.users.length > 0 || prev.tables.products.length > 0)) {
          console.log("[db] backup skipped: database is empty, keeping previous snapshot");
          return;
        }
      }
      const payload = {
        savedAt: new Date().toISOString(),
        reason,
        tables: { users: u, products: p, designs: d, orders: o, orderItems: oi, clientSites: cs, consents: c, contactMessages: cm },
      };
      await fsp.mkdir(path.dirname(DB_FILE), { recursive: true });
      const tmp = `${DB_FILE}.tmp`;
      await fsp.writeFile(tmp, JSON.stringify(payload), "utf8");
      await fsp.rename(tmp, DB_FILE); // atomic swap
    } catch (err) {
      console.error("[db] backup failed:", err);
    }
  };
  chain = chain.then(run, run);
  return chain;
}

export type DbBackup = {
  savedAt: string;
  reason?: string;
  tables: {
    users: Array<Record<string, unknown>>;
    products: Array<Record<string, unknown>>;
    designs: Array<Record<string, unknown>>;
    orders: Array<Record<string, unknown>>;
    orderItems: Array<Record<string, unknown>>;
    clientSites: Array<Record<string, unknown>>;
    consents: Array<Record<string, unknown>>;
    contactMessages: Array<Record<string, unknown>>;
  };
};

export function readDbBackup(): DbBackup | null {
  try {
    if (!fs.existsSync(DB_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as DbBackup;
    if (!parsed?.tables || !Array.isArray(parsed.tables.users) || !Array.isArray(parsed.tables.products)) return null;
    return parsed;
  } catch (err) {
    console.error("[db] backup unreadable:", err);
    return null;
  }
}

const revive = <T extends Record<string, unknown>>(row: T): T => {
  const out: Record<string, unknown> = { ...row };
  for (const k of ["createdAt", "updatedAt"]) {
    if (typeof out[k] === "string") out[k] = new Date(out[k] as string);
  }
  return out as T;
};

/** Insert a full backup into an EMPTY database (explicit ids, sequences fixed). */
export async function restoreDbBackup(backup: DbBackup) {
  const t = backup.tables;
  // Order respects foreign keys: users/products first, dependents after.
  if (t.users.length) await db.insert(users).values(t.users.map(revive) as never);
  if (t.products.length) await db.insert(products).values(t.products.map(revive) as never);
  if (t.designs.length) await db.insert(designs).values(t.designs.map(revive) as never);
  if (t.orders.length) await db.insert(orders).values(t.orders.map(revive) as never);
  if (t.orderItems.length) await db.insert(orderItems).values(t.orderItems.map(revive) as never);
  if (t.clientSites.length) await db.insert(clientSites).values(t.clientSites.map(revive) as never);
  if (t.consents.length) await db.insert(consents).values(t.consents.map(revive) as never);
  if (t.contactMessages.length) await db.insert(contactMessages).values(t.contactMessages.map(revive) as never);

  // Fix AUTO_INCREMENT counters so new rows don't collide with restored ids.
  // (InnoDB usually bumps the counter automatically on explicit-id inserts, but we
  // set it explicitly to be safe. Values come from MAX(id), always integers.)
  for (const table of ["users", "products", "designs", "orders", "order_items", "client_sites", "consents", "contact_messages"]) {
    const res = (await db.execute(sql.raw('SELECT COALESCE(MAX(id), 0) + 1 AS next FROM ' + ident(table)))) as unknown as [Array<{ next: number | string }>, unknown];
    const next = Math.max(1, Number(res[0]?.[0]?.next ?? 1));
    if (isMysql()) {
      await db.execute(sql.raw('ALTER TABLE ' + ident(table) + ' AUTO_INCREMENT = ' + next));
    } else {
      await db.execute(sql.raw("SELECT setval(pg_get_serial_sequence('" + table + "','id'), " + next + ", false)"));
    }
  }
}
