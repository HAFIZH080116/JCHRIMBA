import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

/**
 * Flat config (ESLint 9 + eslint-config-next 16).
 * `next lint` sudah dihapus di Next.js 16 — linting dijalankan via CLI ESLint.
 * Docs: node_modules/next/dist/docs/01-app/03-api-reference/05-config/03-eslint.md
 */
const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      // Disallow console.log in production (use console.error/warn for real errors)
      "no-console": ["warn", { allow: ["warn", "error"] }],
      // Enforce consistent imports
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports" },
      ],
      // No unused variables
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "coverage/**",
      "next-env.d.ts",
      "out/**",
    ],
  },
];

export default eslintConfig;
