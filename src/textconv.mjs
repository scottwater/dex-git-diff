import fs from "node:fs";

function normalizeText(value) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim();
}

function truncate(value, max = 100) {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 3)}...`;
}

function isCompleted(task) {
  return task?.completed === true;
}

function isInProgress(task) {
  return !isCompleted(task) && task?.started_at !== null && task?.started_at !== undefined;
}

function getStatusIcon(task) {
  if (isCompleted(task)) return "[x]";
  if (isInProgress(task)) return "[>]";
  return "[ ]";
}

export function renderTaskLine(task) {
  const id = normalizeText(task?.id) || "<missing-id>";
  const name = truncate(normalizeText(task?.name) || "<missing-name>");
  const parentId = normalizeText(task?.parent_id);
  const parentSuffix = parentId ? ` (parent:${parentId})` : "";
  return `${getStatusIcon(task)} ${id}: ${name}${parentSuffix}`;
}

export function renderTasksJsonl(content) {
  if (!content.trim()) return "";

  const lines = content.split(/\r?\n/);
  const rendered = [];
  const warnings = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;

    try {
      const parsed = JSON.parse(line);
      rendered.push(renderTaskLine(parsed));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      warnings.push(`[!] line ${i + 1}: ${message}`);
    }
  }

  rendered.sort((a, b) => a.localeCompare(b));
  return [...rendered, ...warnings].join("\n");
}

export function textconvFromFile(filePath) {
  const content = fs.readFileSync(filePath, "utf8");
  return renderTasksJsonl(content);
}
