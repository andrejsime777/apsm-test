/**
 * Runs once when the server starts. If the preview sandbox came up with an empty
 * database, create the tables and restore data before serving any request —
 * otherwise every page that reads the DB would return a 500.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { ensureDatabase } = await import("./db/bootstrap");
  await ensureDatabase();
}
