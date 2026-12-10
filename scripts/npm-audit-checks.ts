import chalk from "chalk";
import { spawnSync } from "child_process";

type Advisory = {
  severity: string;
  url: string;
};

type Vulnerability = {
  severity: string;
  via: (Advisory | string)[];
};

type AuditOutput = {
  vulnerabilities: Record<string, Vulnerability>;
};

const parseIgnoredVulnerabilityIds = (value?: string): string[] => {
  if (!value) {
    return [];
  }

  return value
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
};

const ignoredVulnerabilityIds = parseIgnoredVulnerabilityIds(
  process.env.INPUT_IGNORED_VULNERABILITIES ??
    process.env.IGNORED_VULNERABILITIES ??
    process.env.INPUT_IGNORED_ADVISORIES ??
    process.env.IGNORED_ADVISORIES,
);

const severityColor = (severity: string) => {
  switch (severity) {
    case "critical":
      return chalk.red.bold(severity);
    case "high":
      return chalk.red(severity);
    case "moderate":
      return chalk.yellow(severity);
    case "low":
      return chalk.blue(severity);
    default:
      return chalk.white(severity);
  }
};

// eslint-disable-next-line no-control-regex
const stripAnsi = (str: string) => str.replace(/\x1B\[[0-9;]*m/g, "");

const padWithAnsi = (str: string, length: number) => {
  const visibleLength = stripAnsi(str).length;
  return str + " ".repeat(Math.max(0, length - visibleLength));
};

const isIgnoredAdvisoryUrl = (url: string) =>
  ignoredVulnerabilityIds.some((ignoredId) => url.includes(ignoredId));

const getAdvisoryUrls = (vulnerability: Vulnerability) =>
  vulnerability.via
    .filter((via): via is Advisory => typeof via === "object")
    .map((via) => via.url);

const getTransitiveRefs = (vulnerability: Vulnerability) =>
  vulnerability.via.filter((via): via is string => typeof via === "string");

const isIgnoredVulnerability = (
  vulnerabilityName: string,
  audit: AuditOutput,
  visited = new Set<string>(),
): boolean => {
  // Treat cycles as resolved so ignored leaf GHSAs cascade through the graph.
  if (visited.has(vulnerabilityName)) {
    return true;
  }

  const vulnerability = audit.vulnerabilities[vulnerabilityName];
  if (!vulnerability) {
    return false;
  }

  const advisoryUrls = getAdvisoryUrls(vulnerability);
  const transitiveRefs = getTransitiveRefs(vulnerability);

  if (advisoryUrls.length === 0 && transitiveRefs.length === 0) {
    return false;
  }

  const nextVisited = new Set(visited);
  nextVisited.add(vulnerabilityName);

  const directAdvisoriesIgnored = advisoryUrls.every(isIgnoredAdvisoryUrl);
  const transitiveVulnerabilitiesIgnored = transitiveRefs.every((ref) =>
    isIgnoredVulnerability(ref, audit, nextVisited),
  );

  return directAdvisoriesIgnored && transitiveVulnerabilitiesIgnored;
};

const result = spawnSync("npm", ["audit", "--json"], { encoding: "utf-8" });

// Offline, or with a registry error, npm prints no report
let audit: AuditOutput;
try {
  audit = JSON.parse(result.stdout) as AuditOutput;
} catch {
  console.error(chalk.red("npm audit printed no report:"));
  console.error(result.stderr || result.stdout || "(no output)");
  process.exit(1);
}

const allVulnerabilities = Object.entries(audit.vulnerabilities);
const violations = allVulnerabilities.filter(
  ([name]) => !isIgnoredVulnerability(name, audit),
);

if (allVulnerabilities.length > 0) {
  const hasViolations = violations.length > 0;

  if (hasViolations) {
    console.error(chalk.red.bold("\nnpm audit found vulnerabilities:\n"));
  } else {
    console.log(
      chalk.yellow("\nnpm audit found vulnerabilities (all ignored):\n"),
    );
  }

  const colPackage = 40;
  const colSeverity = 12;
  const colStatus = 12;

  const header =
    chalk.bold("Package".padEnd(colPackage)) +
    chalk.bold("Severity".padEnd(colSeverity)) +
    chalk.bold("Status".padEnd(colStatus));

  const divider = "─".repeat(colPackage + colSeverity + colStatus);

  const log = hasViolations ? console.error : console.log;

  log(header);
  log(chalk.gray(divider));

  allVulnerabilities.forEach(([name, vulnerability]) => {
    const isIgnored = !violations.some(([vName]) => vName === name);
    const advisories = vulnerability.via
      .filter((v): v is Advisory => typeof v === "object")
      .map((v) => v.url);

    const status = isIgnored ? chalk.gray("ignored") : chalk.red("violation");

    log(
      padWithAnsi(
        isIgnored ? chalk.gray(name) : chalk.white(name),
        colPackage,
      ) +
        padWithAnsi(
          isIgnored
            ? chalk.gray(vulnerability.severity)
            : severityColor(vulnerability.severity),
          colSeverity,
        ) +
        padWithAnsi(status, colStatus),
    );

    advisories.forEach((url) => {
      log(chalk.gray(`  ${url}`));
    });
  });

  log("");

  if (hasViolations) {
    process.exit(1);
  }
} else {
  console.log(chalk.green("npm audit passed"));
}
