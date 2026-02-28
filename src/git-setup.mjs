import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";

export const DRIVER_NAME = "dex-tasks";
export const ATTR_LINE = ".dex/tasks.jsonl diff=dex-tasks";

function shellQuote(value) {
  if (/^[A-Za-z0-9_./:-]+$/.test(value)) return value;
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

function runGit(args, options = {}) {
  return execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    cwd: options.cwd,
  }).trim();
}

function runGitSafe(args, options = {}) {
  try {
    return runGit(args, options);
  } catch {
    return null;
  }
}

function appendIfMissing(filePath, line) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const current = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  const lines = current.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  if (lines.includes(line)) return false;

  const next = current.endsWith("\n") || current.length === 0 ? current : `${current}\n`;
  fs.writeFileSync(filePath, `${next}${line}\n`, "utf8");
  return true;
}

function removeLineIfPresent(filePath, line) {
  if (!fs.existsSync(filePath)) return false;
  const current = fs.readFileSync(filePath, "utf8");
  const lines = current.split(/\r?\n/);
  const filtered = lines.filter((item) => item.trim() !== line && item !== "");
  const changed = filtered.length !== lines.filter((item) => item !== "").length;
  if (!changed) return false;

  const next = filtered.length === 0 ? "" : `${filtered.join("\n")}\n`;
  fs.writeFileSync(filePath, next, "utf8");
  return true;
}

export function buildTextconvCommand(scriptPath, nodePath = process.execPath) {
  return `${shellQuote(nodePath)} ${shellQuote(scriptPath)} textconv`;
}

export function getRepoRoot(cwd = process.cwd()) {
  return runGitSafe(["rev-parse", "--show-toplevel"], { cwd });
}

function resolveGlobalAttributesFile() {
  const configured = runGitSafe(["config", "--global", "--get", "core.attributesFile"]);
  if (configured) return configured;
  const fallback = path.join(os.homedir(), ".config", "git", "attributes");
  runGit(["config", "--global", "core.attributesFile", fallback]);
  return fallback;
}

export function installGlobal(scriptPath, options = {}) {
  const command = buildTextconvCommand(scriptPath, options.nodePath);
  runGit(["config", "--global", `diff.${DRIVER_NAME}.textconv`, command]);
  runGit(["config", "--global", `diff.${DRIVER_NAME}.cachetextconv`, "true"]);

  const attributesFile = resolveGlobalAttributesFile();
  const attributesAdded = appendIfMissing(attributesFile, ATTR_LINE);

  return { command, attributesFile, attributesAdded };
}

export function installRepo(scriptPath, options = {}) {
  const repoRoot = getRepoRoot(options.cwd);
  if (!repoRoot) {
    throw new Error("Not inside a Git repository. Use --global or run inside a repo.");
  }

  const command = buildTextconvCommand(scriptPath, options.nodePath);
  runGit(["config", `diff.${DRIVER_NAME}.textconv`, command], { cwd: repoRoot });
  runGit(["config", `diff.${DRIVER_NAME}.cachetextconv`, "true"], { cwd: repoRoot });

  const attributesFile = options.tracked
    ? path.join(repoRoot, ".gitattributes")
    : path.join(repoRoot, ".git", "info", "attributes");
  const attributesAdded = appendIfMissing(attributesFile, ATTR_LINE);

  return { repoRoot, command, attributesFile, attributesAdded, tracked: !!options.tracked };
}

export function uninstallGlobal() {
  runGitSafe(["config", "--global", "--unset", `diff.${DRIVER_NAME}.textconv`]);
  runGitSafe(["config", "--global", "--unset", `diff.${DRIVER_NAME}.cachetextconv`]);

  const attributesFile =
    runGitSafe(["config", "--global", "--get", "core.attributesFile"]) ||
    path.join(os.homedir(), ".config", "git", "attributes");
  const attributesRemoved = removeLineIfPresent(attributesFile, ATTR_LINE);

  return { attributesFile, attributesRemoved };
}

export function uninstallRepo(options = {}) {
  const repoRoot = getRepoRoot(options.cwd);
  if (!repoRoot) {
    throw new Error("Not inside a Git repository.");
  }

  runGitSafe(["config", "--unset", `diff.${DRIVER_NAME}.textconv`], { cwd: repoRoot });
  runGitSafe(["config", "--unset", `diff.${DRIVER_NAME}.cachetextconv`], {
    cwd: repoRoot,
  });

  const infoFile = path.join(repoRoot, ".git", "info", "attributes");
  const trackedFile = path.join(repoRoot, ".gitattributes");
  const removedInfo = removeLineIfPresent(infoFile, ATTR_LINE);
  const removedTracked = options.tracked ? removeLineIfPresent(trackedFile, ATTR_LINE) : false;

  return { repoRoot, removedInfo, removedTracked, infoFile, trackedFile };
}

export function doctor(cwd = process.cwd()) {
  const repoRoot = getRepoRoot(cwd);
  const driver = runGitSafe(["config", "--get", `diff.${DRIVER_NAME}.textconv`], {
    cwd: repoRoot ?? cwd,
  });
  const globalDriver = runGitSafe(["config", "--global", "--get", `diff.${DRIVER_NAME}.textconv`]);
  const attr = repoRoot
    ? runGitSafe(["check-attr", "diff", "--", ".dex/tasks.jsonl"], { cwd: repoRoot })
    : null;

  return {
    repoRoot,
    driver: driver || null,
    globalDriver: globalDriver || null,
    attr: attr || null,
  };
}
