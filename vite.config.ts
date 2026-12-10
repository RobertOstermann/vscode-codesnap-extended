/** Builds the React webview into `dist/webview/`. Run by `scripts/build.ts`. */

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "url";
import { defineConfig } from "vite";

const fromRoot = (path: string): string =>
  fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  // The webview loads files from a `vscode-resource` address, so no `/` paths
  base: "./",
  publicDir: false,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fromRoot("./src"),
      "@webview": fromRoot("./webview"),
    },
  },
  build: {
    outDir: "dist/webview",
    target: "es2022",
    cssCodeSplit: false,
    rolldownOptions: {
      input: fromRoot("./webview/Main.tsx"),
      // The extension builds the page itself, so the names have to be fixed
      output: {
        format: "iife",
        entryFileNames: "main.js",
        assetFileNames: "main[extname]",
      },
    },
  },
});
