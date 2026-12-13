import { defineConfig } from "drizzle-kit";

const url = process.env.DATABASE_URL;
if (!url) {
  // drizzle-kit generate can run without a live URL in some workflows; migrate requires it.
  console.warn("DATABASE_URL is not set. Migrations that require a connection will fail.");
}

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./src/migrations",
  dialect: "postgresql",
  dbCredentials: { url: url ?? "postgresql://placeholder:placeholder@localhost:5432/workpulse" },
  strict: true,
  verbose: true,
});
