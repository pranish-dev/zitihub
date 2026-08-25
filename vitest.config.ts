import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    testTimeout: 30000,
    hookTimeout: 30000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
      // Allow importing server modules (e.g. lib/storage.ts) under vitest
      "server-only": path.resolve(__dirname, "tests/empty-module.ts"),
    },
  },
});
