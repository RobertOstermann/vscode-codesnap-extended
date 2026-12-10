/**
 * Setup script for this repo. Guides developers through the initial project
 * setup by checking and installing required dependencies.
 *
 * Usage: npm run setup
 *
 * Uses only Node built-ins so it can run before `npm install` (the same reason
 * as `node-version-checks.ts`).
 *
 * Options:
 *
 * - -h, --help: Display this help message
 */

import { execSync, spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";
import { fileURLToPath } from "url";
import { styleText } from "util";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type StepStatus = "PENDING" | "RUNNING" | "DONE" | "SKIPPED" | "FAILED";

type SetupStep = {
  /** Display name of the step, shown in the summary and prompts. */
  name: string;
  /**
   * Short description of what the step does, shown alongside the name in
   * prompts.
   */
  description: string;
  /**
   * If provided and the user confirms the initial prompt, a second confirmation
   * prompt is shown using this message. Useful for destructive actions.
   */
  descriptionConfirm?: string;
  /** Returns true if the step is already satisfied and can be skipped. */
  check: () => boolean;
  /** Performs the step's action. Should throw on failure. */
  run: () => Promise<void>;
  /** If true, a failure will abort the entire setup process. */
  required: boolean;
};

// ---------------------------------------------------------------------------
// Helpers — readline-based prompt (no @inquirer/prompts dependency)
// ---------------------------------------------------------------------------

/** Asks a yes/no question on the terminal and returns the answer. */
function confirm(
  message: string,
  defaultValue = true,
  reconfirmMessage?: string,
): Promise<boolean> {
  return new Promise((resolve) => {
    const hint = defaultValue ? "Y/n" : "y/N";
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question(
      `${message}\n  ${styleText("dim", `Confirm: (${hint})`)} `,
      async (answer) => {
        rl.close();
        const trimmed = answer.trim().toLowerCase();
        const result =
          trimmed === "" ? defaultValue : trimmed === "y" || trimmed === "yes";

        if (result && reconfirmMessage) {
          resolve(await confirm(styleText("red", reconfirmMessage), false));
        } else {
          resolve(result);
        }
      },
    );
  });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, "..");

/**
 * Runs a shell command and returns stdout as a trimmed string, or null on
 * error.
 */
function tryExec(cmd: string): string | null {
  try {
    return execSync(cmd, { stdio: "pipe" }).toString().trim();
  } catch {
    return null;
  }
}

/** Spawns a command with inherited stdio, returning its exit code. */
function runInteractive(cmd: string, args: string[]): Promise<number> {
  return new Promise((resolve) => {
    const proc = spawn(cmd, args, {
      stdio: "inherit",
      cwd: ROOT,
      env: { ...process.env, FORCE_COLOR: "1" },
    });
    proc.on("close", (code) => resolve(code ?? 1));
    proc.on("error", () => resolve(1));
  });
}

/** Prints a bold cyan section header with surrounding separators. */
function printHeader(title: string): void {
  const width = process.stdout.columns ?? 80;
  const separator = styleText("dim", "─".repeat(width));
  console.log(`\n${separator}`);
  console.log(styleText(["bold", "cyan"], title));
  console.log(separator);
}

/** Prints a single step with its status symbol, name, and optional detail. */
function printStep(name: string, status: StepStatus, detail = ""): void {
  const symbols: Record<StepStatus, string> = {
    PENDING: styleText("dim", "○"),
    RUNNING: styleText("cyan", "◌"),
    DONE: "✅",
    SKIPPED: styleText("yellow", "⏭ "),
    FAILED: "❌",
  };
  const symbol = symbols[status];
  const nameStr = styleText("bold", name);
  const detailStr = detail ? styleText("dim", ` — ${detail}`) : "";
  console.log(`  ${symbol} ${nameStr}${detailStr}`);
}

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

/** Returns true if asdf is available on the PATH. */
function checkAsdf(): boolean {
  return tryExec("asdf version") !== null;
}

/** Returns true if `legacy_version_file = yes` is present in ~/.asdfrc. */
function checkAsdfLegacyVersionFile(): boolean {
  const asdfRcPath = path.join(process.env["HOME"] ?? "~", ".asdfrc");
  if (!fs.existsSync(asdfRcPath)) return false;
  const contents = fs.readFileSync(asdfRcPath, "utf-8");
  return /^\s*legacy_version_file\s*=\s*yes\s*$/m.test(contents);
}

/** Returns true if node_modules exists in the project root. */
function checkNodeModules(): boolean {
  if (!fs.existsSync(path.join(ROOT, "node_modules"))) return false;
  return tryExec("npm ls --depth=0 2>/dev/null") !== null;
}

/** The Node.js version pinned in `.nvmrc`, or null if the file is missing. */
function readRequiredNodeVersion(): string | null {
  const nvmrcPath = path.join(ROOT, ".nvmrc");
  if (!fs.existsSync(nvmrcPath)) return null;
  return fs.readFileSync(nvmrcPath, "utf-8").trim().replace(/^v/, "") || null;
}

/** Returns true if the asdf `nodejs` plugin is installed. */
function checkAsdfNodePlugin(): boolean {
  const plugins = tryExec("asdf plugin list 2>/dev/null");
  return plugins?.split("\n").some((x) => x.trim() === "nodejs") ?? false;
}

/** Returns true if the `.nvmrc` Node.js version is installed via asdf. */
function checkAsdfNodeVersion(): boolean {
  const version = readRequiredNodeVersion();
  if (!version) return true;
  return tryExec(`asdf where nodejs ${version} 2>/dev/null`) !== null;
}

// ---------------------------------------------------------------------------
// Step runners
// ---------------------------------------------------------------------------

/**
 * Installs asdf via Homebrew, then exits so the developer can configure their
 * shell.
 */
async function installAsdf(): Promise<void> {
  console.log(styleText("dim", "\n  Installing asdf via Homebrew...\n"));
  const code = await runInteractive("brew", ["install", "asdf"]);
  if (code !== 0) throw new Error("brew install asdf failed");
  console.log(
    styleText(
      "yellow",
      "\n  ⚠️  asdf installed. Make sure to add it to your shell profile:\n" +
        styleText(
          "dim",
          "     https://asdf-vm.com/guide/getting-started.html#_3-install-asdf\n",
        ) +
        "\n  Then re-run this script.\n",
    ),
  );
  process.exit(0);
}

/** Appends `legacy_version_file = yes` to ~/.asdfrc. */
async function enableAsdfLegacyVersionFile(): Promise<void> {
  const asdfRcPath = path.join(process.env["HOME"] ?? "~", ".asdfrc");
  fs.appendFileSync(asdfRcPath, "\nlegacy_version_file = yes\n");
  console.log(
    styleText("dim", `\n  Wrote legacy_version_file = yes to ${asdfRcPath}\n`),
  );
}

/** Adds the asdf `nodejs` plugin. */
async function addAsdfNodePlugin(): Promise<void> {
  const code = await runInteractive("asdf", ["plugin", "add", "nodejs"]);
  if (code !== 0) throw new Error("asdf plugin add nodejs failed");
}

/** Installs the `.nvmrc` Node.js version via asdf, then reshims. */
async function installAsdfNodeVersion(): Promise<void> {
  const version = readRequiredNodeVersion();
  if (!version) throw new Error(".nvmrc not found");

  console.log(
    styleText("dim", `\n  Running asdf install nodejs ${version}...\n`),
  );
  const code = await runInteractive("asdf", ["install", "nodejs", version]);
  if (code !== 0) throw new Error(`asdf install nodejs ${version} failed`);

  const reshimCode = await runInteractive("asdf", ["reshim", "nodejs"]);
  if (reshimCode !== 0) throw new Error("asdf reshim failed");
}

/** Runs `npm install` to install JavaScript dependencies. */
async function installNodeModules(): Promise<void> {
  const code = await runInteractive("npm", ["install"]);
  if (code !== 0) throw new Error("npm install failed");
}

// ---------------------------------------------------------------------------
// Steps definition
// ---------------------------------------------------------------------------

const steps: SetupStep[] = [
  {
    name: "asdf",
    description: "Version manager — installs via Homebrew if missing",
    check: checkAsdf,
    run: installAsdf,
    required: true,
  },
  {
    name: "asdf legacy_version_file",
    description: "Enables .nvmrc support so asdf picks up the pinned Node.js",
    check: checkAsdfLegacyVersionFile,
    run: enableAsdfLegacyVersionFile,
    required: true,
  },
  {
    name: "asdf nodejs plugin",
    description: "Adds the asdf nodejs plugin",
    check: checkAsdfNodePlugin,
    run: addAsdfNodePlugin,
    required: true,
  },
  {
    name: "Node.js",
    description: `Installs Node.js ${readRequiredNodeVersion() ?? ""} from .nvmrc via asdf`,
    check: checkAsdfNodeVersion,
    run: installAsdfNodeVersion,
    required: true,
  },
  {
    name: "npm install",
    description: "Installs JavaScript dependencies",
    check: checkNodeModules,
    run: installNodeModules,
    required: true,
  },
];

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

/** Prints the summary table and next-steps instructions. */
function printSummary(
  results: Record<string, StepStatus>,
  failed: number,
  skipped: number,
): void {
  printHeader("📊  Summary");

  for (const step of steps) {
    const status = results[step.name] ?? "PENDING";
    printStep(step.name, status);
  }

  if (failed === 0) {
    console.log(
      styleText(["bold", "green"], "\nSetup complete! Next steps:\n"),
    );

    console.log(
      styleText("cyan", "  • Watch and rebuild:      ") +
        styleText("dim", "npm run watch (then F5 to launch the extension)"),
    );
    console.log(
      styleText("cyan", "  • Build the extension:    ") +
        styleText("dim", "npm run build"),
    );
    console.log(
      styleText("cyan", "  • Run code checks:       ") +
        styleText("dim", "npm run checks\n"),
    );

    if (skipped > 0) {
      console.log(
        styleText(
          "yellow",
          `  ℹ️  ${skipped} optional step(s) were skipped. Re-run this script to set them up.\n`,
        ),
      );
    }
  } else {
    console.log(
      styleText(
        ["bold", "yellow"],
        `\n⚠️  Setup finished with ${failed} failure(s). Check the output above.\n`,
      ),
    );
  }
}

/** Prints usage information and exits. */
function printHelp(): void {
  console.log(`
${styleText("bold", "Usage:")} npm run setup ${styleText("dim", "-- [options]")}

${styleText("bold", "Options:")}
  ${styleText("cyan", "-h, --help")}      Display this help message

${styleText("bold", "Steps:")}
${steps.map((s) => `  ${styleText("cyan", s.name)}  ${styleText("dim", s.description)}  ${s.required ? "" : styleText("yellow", "(optional)")}`).join("\n")}
  `);
  process.exit(0);
}

const shouldHelp =
  process.argv.indexOf("--help") !== -1 || process.argv.indexOf("-h") !== -1;

/** Entry point — runs all setup steps in sequence, prompting for optional ones. */
async function main(): Promise<void> {
  console.log(styleText(["bold", "cyan"], "\n🎨  Developer Setup\n"));

  if (shouldHelp) {
    printHelp();
  }

  console.log("This script will check your environment and install missing");
  console.log("dependencies required to run the project.\n");

  printHeader("📋  Steps");
  for (const step of steps) {
    const passing = step.check();
    printStep(
      step.name,
      passing ? "DONE" : "PENDING",
      passing ? "already satisfied" : step.required ? "required" : "optional",
    );
  }

  const pendingSteps = steps.filter((step) => !step.check());

  if (pendingSteps.length === 0) {
    const allDone = Object.fromEntries(
      steps.map((step) => [step.name, "DONE" as StepStatus]),
    );
    printSummary(allDone, 0, 0);
    process.exit(0);
  }

  printHeader("🚀  Running setup");

  const results: Record<string, StepStatus> = {};

  for (const step of steps) {
    const alreadySatisfied = step.check();

    if (alreadySatisfied) {
      results[step.name] = "DONE";
      printStep(step.name, "DONE", "already satisfied");
      continue;
    }

    const label = step.required
      ? styleText("bold", step.name)
      : `${styleText("bold", step.name)} ${styleText("yellow", "(optional)")}`;

    const shouldRun = await confirm(
      `\n  Run step: ${label} — ${styleText("dim", step.description)}?`,
      true,
      step.descriptionConfirm,
    );

    if (!shouldRun) {
      results[step.name] = "SKIPPED";
      printStep(step.name, "SKIPPED");
      continue;
    }

    printStep(step.name, "RUNNING");

    try {
      await step.run();
      results[step.name] = "DONE";
      printStep(step.name, "DONE");
    } catch (err) {
      results[step.name] = "FAILED";
      printStep(
        step.name,
        "FAILED",
        err instanceof Error ? err.message : String(err),
      );

      if (step.required) {
        console.log(
          styleText(
            "red",
            `\n  Required step "${step.name}" failed. Aborting setup.\n`,
          ),
        );
        process.exit(1);
      }
    }
  }

  const skipped = Object.values(results).filter((s) => s === "SKIPPED").length;
  const failed = Object.values(results).filter((s) => s === "FAILED").length;

  printSummary(results, failed, skipped);

  if (failed > 0) process.exit(1);
}

main().catch((err: unknown) => {
  console.error(styleText("red", "\nUnexpected error during setup:"), err);
  process.exit(1);
});
