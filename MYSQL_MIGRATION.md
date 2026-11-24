# Dual-Database Support: PostgreSQL (preview) + MySQL (cPanel production)

The app now runs on **both** engines with one codebase — the dialect is chosen from the
`DATABASE_URL` scheme at runtime:

- `postgresql://...` → `pg` driver + `src/db/schema.pg.ts` (used by the preview sandbox)
- `mysql://...`      → `mysql2` driver + `src/db/schema.mysql.ts` (used on your cPanel host)

`src/db/schema.ts` re-exports the right tables, `src/db/index.ts` picks the pool/driver and
provides dialect-safe write helpers (`insertRow`, `updateRows`, `deleteRows` — MySQL has no
`RETURNING`), and `src/lib/dialect.ts` provides dialect-aware SQL fragments (`COUNT_INT`,
`ident`, `monthExpr`, …). `drizzle.config.ts` picks `dialect` + schema file from the URL too.

The sections below are the MySQL migration reference (what changes when `DATABASE_URL` is `mysql://`).

---

## 1. Terminal commands — swap the drivers

```bash
# Remove the PostgreSQL driver + its types
npm uninstall pg @types/pg

# Install the MySQL driver used by Drizzle's mysql2 dialect
npm install mysql2

# (optional, for pushing schema from CLI)
# drizzle-kit is already a devDependency and supports dialect: "mysql"
```

`package.json` ends up with:
```json
"dependencies": {
  "mysql2": "^3.x",
  "drizzle-orm": "^0.45.x"
}
```

---

## 2. Config + connection code

### `drizzle.config.ts`
```ts
import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "mysql", // was "postgresql"
  schema: "./src/db/schema.ts",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "", // mysql://user:pass@host:3306/db
  },
});
```

### `src/db/index.ts`
```ts
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required");

// mysql2's createPool has no `uri` option, so parse the URL manually:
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

export const pool = mysql.createPool({
  ...parseMysqlUrl(databaseUrl),
  connectionLimit: 10,
  decimalNumbers: false, // DECIMAL stays string; app code coerces with Number()/parseFloat()
  dateStrings: false,    // dates come back as JS Date
  timezone: "Z",
});

export const db = drizzle(pool);

// MySQL has no RETURNING: read insertId from the insert result, then SELECT the row.
export function insertIdOf(result: unknown): number {
  const r = result as { insertId?: number | string; 0?: { insertId?: number | string } };
  return Number(r?.[0]?.insertId ?? r?.insertId ?? 0);
}
export function affectedRowsOf(result: unknown): number {
  const r = result as { affectedRows?: number; 0?: { affectedRows?: number } };
  return Number(r?.[0]?.affectedRows ?? r?.affectedRows ?? 0);
}
```

Pattern for replacing `.returning()` (not supported on MySQL):
```ts
// BEFORE (pg): const [row] = await db.insert(users).values(v).returning();
// AFTER (mysql):
const res = await db.insert(users).values(v);
const [row] = await db.select().from(users).where(eq(users.id, insertIdOf(res))).limit(1);

// UPDATE ... RETURNING -> update, check affectedRowsOf(res) > 0, then SELECT
// DELETE ... RETURNING -> delete, check affectedRowsOf(res) > 0
```

---

## 3. Schema cheat sheet — pg-core → mysql-core

| PostgreSQL (`drizzle-orm/pg-core`) | MySQL (`drizzle-orm/mysql-core`) | Notes |
|---|---|---|
| `import { pgTable, serial, ... }` | `import { mysqlTable, int, ... }` | change the import source |
| `pgTable("users", {...})` | `mysqlTable("users", {...})` | same table name |
| `serial("id").primaryKey()` | `int("id").autoincrement().primaryKey()` | MySQL AUTO_INCREMENT |
| `uuid("id").defaultRandom().primaryKey()` | `varchar("id", { length: 36 }).primaryKey()` + generate id in code (e.g. `crypto.randomUUID()`), or `binary(16)` | MySQL has no native uuid type |
| `numeric("price", { precision: 10, scale: 2 })` | `decimal("price", { precision: 10, scale: 2, mode: "number" })` | `mode: "number"` keeps JS numbers (default is string) |
| `real("x")` | `float("x")` | |
| `jsonb("data").$type<T>()` | `json("data").$type<T>()` | MariaDB maps JSON to LONGTEXT+CHECK; **do not use `.default([])`** — JSON defaults are unreliable; always insert the value |
| `text("col")` | `text("col")` — or `longtext("col")` | MySQL TEXT is 64KB; base64 images/data-URLs need `longtext` (16MB… 4GB) |
| `varchar("x", { length: 191 })` | identical | |
| `boolean("x").default(true)` | identical (tinyint(1)) | |
| `timestamp("x").defaultNow()` | identical (`DEFAULT current_timestamp()`) | MySQL TIMESTAMP is UTC; 2038 limit — fine for this app |
| `.references(() => users.id, { onDelete: "cascade" })` | identical | FKs enforced by InnoDB |
| `.onConflictDoNothing({ target })` | **not supported** — do `SELECT` first, then `INSERT` (see `insertUserIfMissing` in `src/db/seed.ts`) | |
| `.onConflictDoUpdate({ target, set })` | `.onDuplicateKeyUpdate({ set })` | |
| `.returning()` | **not supported** — use `insertIdOf()` + `SELECT` | |
| `sql` count casts `count(*)::int` | `count(*)` (mysql2 returns a JS number for COUNT) | |
| `sum(x::numeric)` | `sum(x)` | |
| `to_char(date_trunc('month', c), 'YYYY-MM')` | `date_format(c, '%Y-%m')` | |
| `now() - interval '6 months'` | `now() - INTERVAL 6 MONTH` | |
| `to_regclass('public.t')` | `information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?` | |
| `setval(pg_get_serial_sequence(...))` | `ALTER TABLE \`t\` AUTO_INCREMENT = <max(id)+1>` | InnoDB also auto-bumps on explicit-id inserts |
| double-quoted identifiers `"users"."id"` in raw SQL | backticks `` `users`.`id` `` (in TS template literals escape as `` \` `` or use string concat) | MySQL treats `"` as a string literal by default |
| `db.execute(...)` returning `{ rows }` (pg) | returns `[rows, fields]` tuple (mysql2) | access as `res[0]` |

---

## 4. `.env` template for cPanel MySQL

In cPanel: **MySQL Databases** → create DB + user, add user to DB (ALL PRIVILEGES).
Names are prefixed with your cPanel username, e.g. `cpaneluser_apsm`.

```env
# cPanel MySQL — app on the same server uses localhost:3306
DATABASE_URL=mysql://cpaneluser_apsmuser:DB_PASSWORD@localhost:3306/cpaneluser_apsm

# If the app connects from another server, use the remote host instead:
# DATABASE_URL=mysql://cpaneluser_apsmuser:DB_PASSWORD@mysql.yourdomain.com:3306/cpaneluser_apsm
# (enable "Remote MySQL" in cPanel and add the connecting host/IP)

AUTH_SECRET=change_me_to_a_long_random_string
NODE_ENV=production
PORT=3000
```

Then push the schema and seed:
```bash
npx drizzle-kit push --force   # creates all tables (dialect: mysql)
npx tsx src/db/seed.ts          # seeds demo accounts + catalog
```

---

## Validation performed in this migration
- Installed MariaDB 10.11 locally and ran the **entire app** against it (not just compiled).
- `drizzle-kit push` created all 8 tables; seed + snapshot-restore verified.
- Smoke-tested over HTTP: health (SQL `select 1`), login, `/api/auth/me`, products API,
  account page, admin dashboard raw-SQL stats (revenue/users/orders), placing an order
  (insertId path), admin status change (affectedRows path), saving a design from an order,
  profile update. All green.
