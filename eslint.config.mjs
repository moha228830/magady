import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** The layers, inside out: domain ← server and lib ← components ← app. An import may only point inwards. */
const FRAMEWORK = ["next", "next/*", "react", "react-dom"];
const layer = (files, forbidden) => ({
  files,
  rules: {
    "no-restricted-imports": [
      "error",
      { patterns: [{ group: forbidden, message: "This layer must not depend on that one (see docs/architecture.md)." }] },
    ],
  },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  layer(["src/domain/**"], [...FRAMEWORK, "@/*", "../*"]),
  layer(["src/server/**"], [...FRAMEWORK, "@/app/*", "@/components/*", "**/app/**", "**/components/**"]),
  layer(["src/lib/**"], ["@/app/*", "@/components/*", "@/server/*", "**/server/**"]),
  layer(["src/components/**"], ["@/app/*", "@/server/*"]),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "store/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
