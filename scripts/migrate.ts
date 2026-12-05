import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

// Vercel sets VERCEL_ENV to "production", "preview" or "development" during
// its build. Every environment currently shares the same Neon database (see
// B1 notes), so a preview or branch deploy must never run migrations against
// it. VERCEL_ENV is unset for a local `npm run db:migrate`, which is an
// explicit, manual invocation and is allowed to proceed.
const vercelEnv = process.env.VERCEL_ENV;
if (vercelEnv && vercelEnv !== "production") {
  console.log(`Skipping migrations: VERCEL_ENV=${vercelEnv} (migrations only run for production deploys).`);
  process.exit(0);
}

async function main() {
  const sql = neon(process.env.DATABASE_URL!);
  const db = drizzle(sql);
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Migrations applied.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
