git import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const directory = new URL("../problems/", import.meta.url);
const files = readdirSync(directory).filter(file => file.endsWith(".json"));
const text = value => typeof value === "string" && value.trim().length > 0;
const fields = ["heading", "caption", "label", "fact"];
const groups = ["focus", "reject", "dim"];
const allowed = new Set([...fields, ...groups, "values", "columns", "indices"]);
let count = 0;
const orders = new Set();
assert(files.length);
for (const file of files) {
  assert.match(file, /^[a-z0-9-]+\.json$/);
  const lesson = JSON.parse(readFileSync(new URL(file, directory), "utf8"));
  assert(Number.isInteger(lesson.order) && lesson.order > 0 && !orders.has(lesson.order), file + " needs a unique positive order");
  orders.add(lesson.order);
  assert(text(lesson.title) && text(lesson.topic), file + " needs a title and topic");
  assert(Array.isArray(lesson.steps) && lesson.steps.length >= 2, file + " needs at least two steps");
  for (const [i, step] of lesson.steps.entries()) {
    const id = file + " step " + (i + 1);
    for (const key of Object.keys(step)) assert(allowed.has(key), id + " unknown field " + key);
    for (const key of fields) assert(text(step[key]), id + " missing " + key);
    const {values, columns = values?.length, indices = false} = step;
    assert(Array.isArray(values) && values.length > 0, id + " invalid values");
    assert(values.every(v => Number.isFinite(v) || text(v)), id + " invalid tile");
    assert(Number.isInteger(columns) && columns >= 1 && columns <= 9 &&
      values.length % columns === 0, id + " invalid grid");
    assert(typeof indices === "boolean" && (!indices || values.length === columns), id + " invalid indices");
    const seen = new Set();
    for (const group of groups) {
      if (!(group in step)) continue;
      assert(Array.isArray(step[group]), id + " invalid " + group);
      for (const pos of step[group]) {
        assert(Number.isInteger(pos) && pos >= 0 && pos < values.length &&
          !seen.has(pos), id + " invalid or repeated tile " + pos);
        seen.add(pos);
      }
    }
    count++;
  }
}
console.log("Validated " + files.length + " lessons and " + count + " steps.");
