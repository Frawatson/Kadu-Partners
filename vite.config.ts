/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 3002,
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
        secure: false,
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html", "json-summary"],
      // Coverage scope is intentionally narrow today: only files with specs.
      // Each later phase widens the scope by removing entries from this list
      // as it adds tests (target: 80% across the full src/ over time).
      exclude: [
        "node_modules/**",
        "src/test/**",
        "src/mocks/**",
        "src/types/**",
        "**/*.d.ts",
        "src/main.tsx",
        "src/App.tsx",
        "dist/**",
        // Untested today — re-include as tests land in later phases.
        "src/components/**",
        "src/features/**",
        "src/layouts/**",
        "src/routes/**",
        "src/stores/location.store.ts",
        "src/lib/api-client.ts",
        "src/lib/query-client.ts",
      ],
      thresholds: {
        branches: 60,
        functions: 60,
        lines: 60,
        statements: 60,
      },
    },
  },
});
