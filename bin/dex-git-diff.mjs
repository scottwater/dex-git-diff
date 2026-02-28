#!/usr/bin/env node

import path from "node:path";
import { fileURLToPath } from "node:url";
import { textconvFromFile } from "../src/textconv.mjs";
import {
  ATTR_LINE,
  doctor,
  installGlobal,
  installRepo,
  uninstallGlobal,
  uninstallRepo,
} from "../src/git-setup.mjs";

function usage() {
  process.stdout.write(
    `dex-git-diff - custom git diff driver for Dex tasks.jsonl

Usage:
  dex-git-diff install [--global | --repo] [--tracked]
  dex-git-diff uninstall [--global | --repo] [--tracked]
  dex-git-diff doctor
  dex-git-diff textconv <tasks.jsonl>

Options:
  --global    Configure global git settings + global attributes file (default)
  --repo      Configure current repo git settings
  --tracked   With --repo, write/remove "${ATTR_LINE}" in .gitattributes
              (default writes/removes in .git/info/attributes)
  -h, --help  Show help
`,
  );
}

function parseInstallFlags(args) {
  const isRepo = args.includes("--repo");
  const isGlobal = args.includes("--global") || !isRepo;
  const tracked = args.includes("--tracked");
  return { isRepo, isGlobal, tracked };
}

function printInstallResult(result) {
  if ("repoRoot" in result) {
    process.stdout.write(`repo: ${result.repoRoot}\n`);
  }
  process.stdout.write(`textconv: ${result.command}\n`);
  process.stdout.write(`attributes: ${result.attributesFile}\n`);
  process.stdout.write(
    result.attributesAdded ? "attributes line: added\n" : "attributes line: already present\n",
  );
}

function runInstall(args, scriptPath) {
  const { isRepo, isGlobal, tracked } = parseInstallFlags(args);
  if (isRepo) {
    const result = installRepo(scriptPath, { tracked });
    printInstallResult(result);
    return;
  }

  if (isGlobal) {
    const result = installGlobal(scriptPath);
    printInstallResult(result);
  }
}

function runUninstall(args) {
  const { isRepo, isGlobal, tracked } = parseInstallFlags(args);
  if (isRepo) {
    const result = uninstallRepo({ tracked });
    process.stdout.write(`repo: ${result.repoRoot}\n`);
    process.stdout.write(`removed .git/info/attributes line: ${result.removedInfo}\n`);
    if (tracked) {
      process.stdout.write(`removed .gitattributes line: ${result.removedTracked}\n`);
    }
    return;
  }

  if (isGlobal) {
    const result = uninstallGlobal();
    process.stdout.write(`global attributes: ${result.attributesFile}\n`);
    process.stdout.write(`removed attributes line: ${result.attributesRemoved}\n`);
  }
}

function runDoctor() {
  const status = doctor();
  process.stdout.write(`repo: ${status.repoRoot ?? "none"}\n`);
  process.stdout.write(`driver(local-or-effective): ${status.driver ?? "missing"}\n`);
  process.stdout.write(`driver(global): ${status.globalDriver ?? "missing"}\n`);
  if (status.repoRoot) {
    process.stdout.write(`attr(.dex/tasks.jsonl): ${status.attr ?? "unknown"}\n`);
  }
}

function runTextconv(args) {
  const filePath = args[0];
  if (!filePath) {
    process.stderr.write("Usage: dex-git-diff textconv <tasks.jsonl>\n");
    process.exit(1);
  }

  const output = textconvFromFile(filePath);
  if (output) {
    process.stdout.write(`${output}\n`);
  }
}

function main() {
  const [, , command = "help", ...args] = process.argv;

  if (command === "help" || command === "--help" || command === "-h") {
    usage();
    return;
  }

  const scriptPath = fileURLToPath(import.meta.url);
  const resolvedScriptPath = path.resolve(scriptPath);

  try {
    if (command === "install") {
      runInstall(args, resolvedScriptPath);
      return;
    }

    if (command === "uninstall") {
      runUninstall(args);
      return;
    }

    if (command === "doctor") {
      runDoctor();
      return;
    }

    if (command === "textconv") {
      runTextconv(args);
      return;
    }

    usage();
    process.exit(1);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`dex-git-diff error: ${message}\n`);
    process.exit(1);
  }
}

main();
