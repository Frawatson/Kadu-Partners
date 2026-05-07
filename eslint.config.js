import js from "@eslint/js";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import reactHooks from "eslint-plugin-react-hooks";
import sonarjs from "eslint-plugin-sonarjs";
import globals from "globals";

export default [
  // ── Ignores ──────────────────────────────────────────────────────────────
  {
    ignores: [
      "dist/**",
      "coverage/**",
      ".lighthouseci/**",
      "playwright-report/**",
      "node_modules/**",
      // Build artifacts emitted by `tsc -b` for vite.config.ts (gitignored).
      "vite.config.js",
      "vite.config.d.ts",
    ],
  },

  // ── Base JS ──────────────────────────────────────────────────────────────
  js.configs.recommended,

  // ── TypeScript + React + SonarJS ─────────────────────────────────────────
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        ecmaFeatures: { jsx: true },
      },
      globals: {
        ...globals.browser,
        ...globals.es2021,
      },
    },
    plugins: {
      "@typescript-eslint": tsPlugin,
      "react-hooks": reactHooks,
      sonarjs,
    },
    rules: {
      // TypeScript recommended
      ...tsPlugin.configs["recommended"].rules,
      // React hooks rules (prevent missing deps, stale closures)
      ...reactHooks.configs.recommended.rules,
      // SonarJS code quality rules
      ...sonarjs.configs.recommended.rules,

      // ── Code quality hard limits ─────────────────────────────────────
      // Cognitive complexity > 15 is a red flag in a UI component.
      // Large form components legitimately reach 10-12. 15 catches genuine spaghetti.
      "sonarjs/cognitive-complexity": ["error", 15],
      // TypeScript handles undefined variable checks better than ESLint.
      // Disabling no-undef avoids false positives on TS types and React globals.
      "no-undef": "off",
      // Duplicate strings repeated 4+ times should be extracted to a constant
      "sonarjs/no-duplicate-string": ["warn", { threshold: 4 }],

      // ── TypeScript overrides ─────────────────────────────────────────
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],

      // ── Console ──────────────────────────────────────────────────────
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },

  // ── E2E test files — relaxed rules ───────────────────────────────────────
  {
    files: ["e2e/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "sonarjs/no-duplicate-string": "off",
      "sonarjs/no-hardcoded-passwords": "off", // Test credentials are intentionally literal
      "no-console": "off",
    },
  },

  // ── Test files — relaxed rules ────────────────────────────────────────────
  {
    files: ["src/**/*.test.{ts,tsx}", "src/test/**"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "sonarjs/no-duplicate-string": "off",
    },
  },

  // ── Mock files — relaxed rules ────────────────────────────────────────────
  {
    files: ["src/mocks/**/*.ts"],
    rules: {
      "sonarjs/no-duplicate-string": "off",
    },
  },
];
