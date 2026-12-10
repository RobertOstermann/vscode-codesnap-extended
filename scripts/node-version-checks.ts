import { readFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { styleText } from "util";

const __dirname = dirname(fileURLToPath(import.meta.url));

const REQUIRED_NODE_VERSION = readFileSync(
  resolve(__dirname, "../.nvmrc"),
  "utf-8",
).trim();
const current = process.versions.node;

// For jobs that install on a default Node image where the version doesn't matter.
if (process.env.SKIP_NODE_CHECK) {
  console.log(
    styleText(
      "gray",
      `Skipping Node.js version check (SKIP_NODE_CHECK set; running ${current}).`,
    ),
  );
  process.exit(0);
}

if (current !== REQUIRED_NODE_VERSION) {
  console.error(
    styleText(
      "red",
      `   Node.js version mismatch!\n` +
        `   Required: ${styleText("bold", REQUIRED_NODE_VERSION)}\n` +
        `   Current:  ${styleText("bold", current)}\n\n` +
        `   Please switch to Node.js ${REQUIRED_NODE_VERSION} before installing.\n` +
        `   If you are using nvm, run:\n` +
        `     ${styleText("cyan", `nvm install ${REQUIRED_NODE_VERSION}`)}\n` +
        `     ${styleText("cyan", `nvm use ${REQUIRED_NODE_VERSION}`)}\n`,
    ),
  );
  process.exit(1);
}

console.log(styleText("green", `Node.js version ${current}`));
