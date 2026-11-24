import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzleMy } from "drizzle-orm/mysql2";
import { Pool as PgPool } from "pg";
import mysql from "mysql2/promise";
import { eq } from "drizzle-orm";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

export const isMysql = () => databaseUrl.startsWith("mysql://");

// mysql2's createPool has no `uri` option, so parse the URL ourselves.
function parseMysqlUrl(url: string) {
  const u = new URL(url);
  return {
    host: u.hostname || "localhost",
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.replace(/^\//, ""),
  };
}

let pool: any; // pg.Pool | mysql.Pool
if (isMysql()) {
  pool = mysql.createPool({
    ...parseMysqlUrl(databaseUrl),
    connectionLimit: 10,
    decimalNumbers: false, // DECIMAL stays string; app code coerces with Number()/parseFloat()
    dateStrings: false,
    timezone: "Z",
  });
} else {
  pool = new PgPool({ connectionString: databaseUrl });
}

export { pool };
// Typed as the PG database for inference; at runtime it is the driver matching DATABASE_URL.
export const db: any = isMysql() ? drizzleMy(pool) : drizzlePg(pool);

/* ------------------------------------------------------------------ */
/* Dialect-safe write helpers (MySQL has no RETURNING clause)          */
/* ------------------------------------------------------------------ */

/** insertId from a mysql2 insert result ([ResultSetHeader, ...]). */
export function insertIdOf(result: unknown): number {
  const r = result as { insertId?: number | string; 0?: { insertId?: number | string } } | undefined;
  return Number(r?.[0]?.insertId ?? r?.insertId ?? 0);
}

/** affectedRows of an UPDATE/DELETE result (mysql2 ResultSetHeader). */
export function affectedRowsOf(result: unknown): number {
  const r = result as { affectedRows?: number; 0?: { affectedRows?: number } } | undefined;
  return Number(r?.[0]?.affectedRows ?? r?.affectedRows ?? 0);
}

/** INSERT + return the row (uses RETURNING on PG, insertId+SELECT on MySQL). */
export async function insertRow(table: any, values: any): Promise<any> {
  const d: any = db;
  if (isMysql()) {
    const res = await d.insert(table).values(values);
    const id = insertIdOf(res);
    const rows = await d.select().from(table).where(eq(table.id, id)).limit(1);
    return rows[0];
  }
  const rows = await d.insert(table).values(values).returning();
  return rows[0];
}

/** UPDATE; returns affected row count. */
export async function updateRows(table: any, set: any, where: any): Promise<number> {
  const d: any = db;
  if (isMysql()) {
    const res = await d.update(table).set(set).where(where);
    return affectedRowsOf(res);
  }
  const rows = await d.update(table).set(set).where(where).returning({ id: table.id });
  return rows.length;
}

/** DELETE; returns affected row count. */
export async function deleteRows(table: any, where: any): Promise<number> {
  const d: any = db;
  if (isMysql()) {
    const res = await d.delete(table).where(where);
    return affectedRowsOf(res);
  }
  const rows = await d.delete(table).where(where).returning({ id: table.id });
  return rows.length;
}
