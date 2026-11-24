import { sql } from "drizzle-orm";

/** True when DATABASE_URL points at MySQL/MariaDB. */
export const isMysql = () => (process.env.DATABASE_URL ?? "").startsWith("mysql://");

/** count(*) as int — PG returns bigint (string via pg driver), MySQL returns number. */
export const COUNT_INT = () => (isMysql() ? "count(*)" : "count(*)::int");

/** sum(col) as int. */
export const SUM_INT = (col: string) => (isMysql() ? `sum(${col})` : `sum(${col})::int`);

/** Quote an identifier for the active dialect (backticks MySQL / double quotes PG). */
export const ident = (name: string) => (isMysql() ? "`" + name + "`" : '"' + name + '"');

/** Month bucket label: 'YYYY-MM'. */
export const monthExpr = (col: unknown) =>
  isMysql() ? sql<string>`date_format(${col}, '%Y-%m')` : sql<string>`to_char(date_trunc('month', ${col}), 'YYYY-MM')`;

/** "older than 6 months" predicate fragment. */
export const olderThan6Months = (col: unknown) =>
  isMysql() ? sql`${col} > now() - INTERVAL 6 MONTH` : sql`${col} > now() - interval '6 months'`;

/** Correlated subquery referencing the outer table's id safely in both dialects. */
export const outerIdRef = (outerTable: string) => ident(outerTable) + "." + ident("id");
