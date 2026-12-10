import { fileURLToPath } from "url";
import { defineConfig } from "vitest/config";

const fromRoot = (path: string): string =>
  fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": fromRoot("./src"),
      "~": fromRoot("./test"),
      "@webview": fromRoot("./webview"),
      // The real module only exists inside VS Code
      vscode: fromRoot("./test/mocks/vscode.ts"),
    },
  },
  test: {
    include: ["src/**/*.test.ts", "webview/**/*.test.{ts,tsx}"],
    environment: "node",
  },
});
