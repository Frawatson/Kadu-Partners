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
      // Exclude non-testable boilerplate and generated files
      exclude: [
        "node_modules/**",
        "src/test/**",
        "src/mocks/**",
        "src/types/**",
        "**/*.d.ts",
        "src/main.tsx",
        "src/App.tsx",
        "dist/**",
      ],
      // TODO: Enable thresholds as coverage grows.
      // Target is 80% across branches/functions/lines/statements.
      // thresholds: { global: { branches: 80, functions: 80, lines: 80, statements: 80 } },
    },
  },
});
