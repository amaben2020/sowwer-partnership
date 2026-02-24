import { config } from "dotenv";
config({ path: ".env.local" });
import { defineConfig } from "drizzle-kit";

// Neon: use direct (non-pooled) connection for migrations — pooled connections
// can cause "relation does not exist" errors during schema changes
const dbUrl = process.env.DATABASE_URL!;
const directUrl =
  process.env.DATABASE_URL_DIRECT || dbUrl.replace("-pooler", "");

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: directUrl,
  },
});
