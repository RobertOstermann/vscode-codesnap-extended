import { baseConfig, tailwindConfig } from "@ostermann/eslint-config";
import { defineConfig, globalIgnores } from "eslint/config";
import checkFilePlugin from "eslint-plugin-check-file";
import importPlugin from "eslint-plugin-import";
import simpleImportSortPlugin from "eslint-plugin-simple-import-sort";
import tsdocPlugin from "eslint-plugin-tsdoc";

export default defineConfig(
  globalIgnores([
    "node_modules",
    "scripts",
    "dist",
    ".claude",
    ".vscode-test",
    "*.vsix",
  ]),
  {
    extends: [baseConfig, tailwindConfig({ entryPoint: "webview/styles.css" })],
  },
  {
    // VS Code extensions are not importable packages
    files: ["**/package.json"],
    rules: {
      "package-json/require-exports": "off",
    },
  },
  {
    // Config files have to use a default export
    files: ["vite.config.ts", "vitest.config.ts"],
    rules: {
      "import/no-default-export": "off",
    },
  },
  {
    plugins: {
      import: importPlugin,
      tsdoc: tsdocPlugin,
      "simple-import-sort": simpleImportSortPlugin,
      "check-file": checkFilePlugin,
    },
    files: ["**/*.{ts,tsx}"],
    settings: {
      react: {
        version: "19",
      },
    },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
);
