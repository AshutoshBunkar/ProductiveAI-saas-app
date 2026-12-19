// Apply only the Notes addition to an existing ZSpace database.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { neon } = require("@neondatabase/serverless");
const { loadEnvConfig } = require("@next/env");

async function setup() {
  const statements = readFileSync(join(__dirname, "../drizzle/0004_workspace_notes.sql"), "utf8")
    .split("--> statement-breakpoint").map(part => part.trim()).filter(Boolean);
  if (process.argv.includes("--dry-run")) {
    console.log(statements.join("\n"));
    return;
  }
  loadEnvConfig(process.cwd(), true);
  const sql = neon(process.env.DATABASE_URL);
  const [existing] = await sql`select to_regclass('public.notes') as name`;
  if (existing.name) {
    console.log("public.notes already exists. Skipped setup. Verify the schema against migration 0004.");
    return;
  }
  await sql.transaction([sql`set local search_path to public`, ...statements.map(text => sql.query(text))]);
  console.log("Created the Notes table and index.");
}

setup().catch(error => {
  console.error("Notes setup failed. Check DATABASE_URL, connectivity and existing ZSpace tables.", error.code ?? "");
  process.exitCode = 1;
});
