import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts", "packages/*/src/**/*.test.ts"],
    environment: "node",
  },
  resolve: {
    alias: {
      "@workpulse/shared": path.resolve(__dirname, "packages/shared/src/index.ts"),
      "@workpulse/domain": path.resolve(__dirname, "packages/domain/src/index.ts"),
      "@workpulse/database": path.resolve(__dirname, "packages/database/src/index.ts"),
    },
  },
});
