import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// Dual-dialect: MySQL on cPanel (mysql://...), PostgreSQL in the local preview sandbox
// (postgresql://...). The schema file and credentials follow the DATABASE_URL scheme.
const url = process.env.DATABASE_URL ?? "";
const isMysql = url.startsWith("mysql://");
const u = new URL(url);

export default defineConfig({
  dialect: isMysql ? "mysql" : "postgresql",
  schema: isMysql ? "./src/db/schema.mysql.ts" : "./src/db/schema.pg.ts",
  dbCredentials: isMysql
    ? {
        host: u.hostname || "localhost",
        port: Number(u.port || 3306),
        user: decodeURIComponent(u.username),
        password: decodeURIComponent(u.password),
        database: u.pathname.replace(/^\//, ""),
      }
    : { url },
});
