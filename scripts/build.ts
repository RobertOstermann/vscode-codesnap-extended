/**
 * Bundles the extension with esbuild into `dist/extension.cjs`, and the React
 * webview with Vite into `dist/webview/` (see `vite.config.ts`).
 *
 * Usage: npm run build -- [options]
 *
 * Options:
 *
 * - --minify: Minify the output (used by `vscode:prepublish`)
 * - --watch: Rebuild when a source file changes
 */

import type { BuildOptions } from "esbuild";
import type { InlineConfig, Rolldown } from "vite";
import { build, context } from "esbuild";
import { rmSync } from "fs";
import { fileURLToPath } from "url";
import { build as viteBuild } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const isMinify = process.argv.includes("--minify");
const isWatch = process.argv.includes("--watch");

const options: BuildOptions = {
  absWorkingDir: root,
  entryPoints: ["src/extension.ts"],
  // `.cjs`, because package.json says `"type": "module"` (for the scripts), and
  // VS Code needs CommonJS. With `.js` the extension fails to load.
  outfile: "dist/extension.cjs",
  bundle: true,
  // The extension host provides `vscode`
  external: ["vscode"],
  format: "cjs",
  platform: "node",
  target: "node20",
  minify: isMinify,
  sourcemap: !isMinify,
  logLevel: "info",
};

const webviewOptions: InlineConfig = {
  root,
  mode: isMinify ? "production" : "development",
  build: {
    minify: isMinify,
    sourcemap: !isMinify,
    watch: isWatch ? {} : null,
  },
};

rmSync(`${root}dist`, { recursive: true, force: true });

if (isWatch) {
  const extensionContext = await context(options);
  await extensionContext.watch();

  const watcher = (await viteBuild(webviewOptions)) as Rolldown.RolldownWatcher;
  // The "extension - watch" task waits for this line
  watcher.on("event", (event) => {
    if (event.code === "END") console.log("Watching for changes...");
  });
} else {
  await Promise.all([build(options), viteBuild(webviewOptions)]);
}
