import { spawnSync } from "child_process";
import { Pool as PgPool } from "pg";
import mysql from "mysql2/promise";

function run(label: string, args: string[]) {
  const started = Date.now();
  const res = spawnSync("npx", args, {
    cwd: process.cwd(),
    env: process.env,
    encoding: "utf8",
    timeout: 180_000,
  });
  const ok = res.status === 0;
  console.log(`[bootstrap] ${label}: ${ok ? "ok" : "FAILED"} (${Date.now() - started}ms)`);
  if (ok && res.stdout) console.log(res.stdout.trim().split("\n").map((l) => `[bootstrap]   ${l}`).join("\n"));
  if (!ok) console.error(res.stderr || res.stdout || res.error);
  return ok;
}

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

const isMysqlUrl = (url: string) => url.startsWith("mysql://");

/**
 * Makes a fresh or wiped preview database usable before the first request:
 *  - tables missing          -> push the schema
 *  - no products or no users -> seed (catalog restored from uploads/_catalog.json / _db.json)
 * Works on both PostgreSQL (sandbox default) and MySQL (cPanel), chosen by DATABASE_URL.
 */
export async function ensureDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) return;

  try {
    if (isMysqlUrl(url)) {
      const pool = mysql.createPool({ ...parseMysqlUrl(url), connectionLimit: 1 });
      try {
        const [tRows] = await pool.query(
          "SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('products','users')",
        );
        const tablesOk = Number((tRows as Array<{ n: number | string }>)[0]?.n ?? 0) === 2;
        if (!tablesOk) {
          console.log("[bootstrap] tables missing — creating schema…");
          if (!run("schema", ["drizzle-kit", "push", "--force"])) return;
        }
        const [pRows] = await pool.query("SELECT COUNT(*) AS n FROM products");
        const [uRows] = await pool.query("SELECT COUNT(*) AS n FROM users");
        if (Number((pRows as any)[0].n) === 0 || Number((uRows as any)[0].n) === 0) {
          console.log("[bootstrap] empty data — restoring…");
          run("seed", ["tsx", "src/db/seed.ts"]);
        }
      } finally {
        await pool.end();
      }
    } else {
      const pool = new PgPool({ connectionString: url, max: 1 });
      try {
        const { rows } = await pool.query(
          "select to_regclass('public.products') is not null as products, to_regclass('public.users') is not null as users",
        );
        if (!rows[0]?.products || !rows[0]?.users) {
          console.log("[bootstrap] tables missing — creating schema…");
          if (!run("schema", ["drizzle-kit", "push", "--force"])) return;
        }
        const p = await pool.query("select count(*)::int as n from products");
        const u = await pool.query("select count(*)::int as n from users");
        if (Number(p.rows[0]?.n ?? 0) === 0 || Number(u.rows[0]?.n ?? 0) === 0) {
          console.log("[bootstrap] empty data — restoring…");
          run("seed", ["tsx", "src/db/seed.ts"]);
        }
      } finally {
        await pool.end();
      }
    }
  } catch (err) {
    console.error("[bootstrap] database check failed:", err);
  }
}
