import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ATTR_LINE, buildTextconvCommand, installRepo } from "../src/git-setup.mjs";

function git(cwd, args) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

test("buildTextconvCommand quotes paths with spaces", () => {
  const cmd = buildTextconvCommand("/tmp/dex diff/bin.mjs", "/usr/local/bin/node");
  assert.equal(cmd, "/usr/local/bin/node '/tmp/dex diff/bin.mjs' textconv");
});

test("installRepo wires config and local attributes", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "dex-git-diff-test-"));
  git(tmpRoot, ["init"]);

  const result = installRepo("/tmp/dex diff/bin.mjs", { cwd: tmpRoot });
  assert.equal(fs.realpathSync(result.repoRoot), fs.realpathSync(tmpRoot));

  const configured = git(tmpRoot, ["config", "--get", "diff.dex-tasks.textconv"]);
  assert.equal(configured, `${process.execPath} '/tmp/dex diff/bin.mjs' textconv`);

  const attrs = fs.readFileSync(path.join(tmpRoot, ".git", "info", "attributes"), "utf8");
  assert.match(attrs, new RegExp(`^${ATTR_LINE}$`, "m"));
});
