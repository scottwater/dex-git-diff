import test from "node:test";
import assert from "node:assert/strict";
import { renderTaskLine, renderTasksJsonl } from "../src/textconv.mjs";

test("renders status icons using Dex conventions", () => {
  assert.equal(
    renderTaskLine({ id: "a", name: "todo", completed: false, started_at: null }),
    "[ ] a: todo",
  );
  assert.equal(
    renderTaskLine({ id: "b", name: "doing", completed: false, started_at: "2026-01-01T00:00:00Z" }),
    "[>] b: doing",
  );
  assert.equal(
    renderTaskLine({ id: "c", name: "done", completed: true, started_at: null }),
    "[x] c: done",
  );
});

test("ignores json fluff and only keeps status/id/name/parent", () => {
  const input = [
    JSON.stringify({
      id: "task1",
      name: "Task One",
      completed: false,
      started_at: null,
      updated_at: "2026-02-23T00:00:00Z",
      metadata: { commit: { sha: "abc123" } },
    }),
    JSON.stringify({
      id: "task2",
      name: "Task Two",
      completed: true,
      started_at: "2026-02-22T00:00:00Z",
      parent_id: "task1",
      result: "long explanation",
    }),
  ].join("\n");

  const output = renderTasksJsonl(input);
  assert.equal(output, "[ ] task1: Task One\n[x] task2: Task Two (parent:task1)");
});

test("surfaces invalid json lines as warnings", () => {
  const input = [
    "{\"id\":\"ok\",\"name\":\"Good\",\"completed\":false}",
    "{bad-json",
  ].join("\n");

  const output = renderTasksJsonl(input);
  assert.match(output, /^\[ \] ok: Good\n\[!\] line 2:/);
});
