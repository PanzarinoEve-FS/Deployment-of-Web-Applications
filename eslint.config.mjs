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
    // The Jekyll site has no JavaScript source, and its build output in
    // jekyll/_site/ includes a copy of this site's compiled JavaScript.
    "jekyll/**",
    // The Module 2 MERN app is its own project with its own ESLint config.
    "CRUDAPI/**",
    // So is the React Native demo.
    "my-app/**",
  ]),
]);

export default eslintConfig;
