import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Berkas hasil emit Prisma ORM 8 dan snapshot migrasinya:
    "src/prisma/**",
    "migrations/**",
  ]),
  {
    rules: {
      // Allow usage of 'any' type
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
]);

export default eslintConfig;
