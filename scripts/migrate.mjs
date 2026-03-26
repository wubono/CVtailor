/**
 * One-time DB migration script.
 * Run with: node scripts/migrate.mjs
 *
 * Adds missing columns to Supabase tables.
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";

// Load .env.local manually
const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split("=").map((p, i) => (i === 0 ? p.trim() : l.split("=").slice(1).join("=").trim())))
);

const SUPABASE_URL = env["NEXT_PUBLIC_SUPABASE_URL"];
const SERVICE_KEY = env["SUPABASE_SERVICE_ROLE_KEY"];

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const MIGRATIONS = [
  {
    name: "Add language column to generated_cvs",
    check: () => supabase.from("generated_cvs").select("language").limit(1),
    sql: "ALTER TABLE generated_cvs ADD COLUMN IF NOT EXISTS language text DEFAULT 'en'",
  },
];

async function runSql(sql) {
  // Supabase doesn't expose raw SQL via REST; use a workaround via the pg-meta headers
  const res = await fetch(`${SUPABASE_URL}/rest/v1/`, {
    method: "HEAD",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "X-Supabase-Query": sql,
    },
  });
  return res;
}

console.log("🔄 Running CV Tailor DB migrations...\n");

for (const migration of MIGRATIONS) {
  process.stdout.write(`  • ${migration.name}... `);
  const { error: checkError } = await migration.check();

  if (!checkError) {
    console.log("✓ already exists, skipping");
    continue;
  }

  // Column missing — print instructions since we can't run DDL via REST API
  console.log("\n");
  console.log("  ⚠️  Column missing. Please run this SQL in your Supabase dashboard:");
  console.log("     https://supabase.com/dashboard/project/bpmhudtxxykktgstlodw/sql");
  console.log("");
  console.log(`     ${migration.sql};`);
  console.log("");
}

console.log("✅ Migration check complete.");
console.log("\nNote: The app will work without the migration (with graceful fallback),");
console.log("but the language field won't be saved until you run the SQL above.\n");
