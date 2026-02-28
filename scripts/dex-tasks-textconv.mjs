#!/usr/bin/env node

import { pathToFileURL } from "node:url";
import { renderTaskLine, renderTasksJsonl, textconvFromFile } from "../src/textconv.mjs";

function runCli() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: dex-tasks-textconv.mjs <path-to-tasks.jsonl>");
    process.exit(1);
  }

  try {
    const output = textconvFromFile(filePath);
    if (output) {
      process.stdout.write(`${output}\n`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Failed to read "${filePath}": ${message}`);
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}

export { renderTaskLine, renderTasksJsonl };
