// Run manually with the directory containing the two frozen synthetic recordings.
// Only export the fields used by the public walkthrough.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
const source = process.argv[2];
if (!source) throw Error("Pass the path to benchmarks/solver/results");
const read = (name) =>
  JSON.parse(readFileSync(join(source, name + ".json"), "utf8"));
const week = read("one-more-yes").case;
const month = read("four-week-film-case");
function cell(s) {
  if (s.is_training) return "Training AM";
  if (s.type === "OFF") return "Off";
  return s.type + " " + s.role;
}
function grid(weeks) {
  return weeks[0].table.map((row) => row.shifts.map(cell));
}
function metrics(q) {
  const t = q.totals;
  return [
    t.covered_units,
    t.labour_hours,
    t.consecutive_breaks,
    t.preferred_shifts,
    t.pending_honoured,
    t.approved_honoured,
    q.hard_errors.length,
  ];
}
for (const x of [week, month]) {
  assert.deepEqual(x.comparison.coverage_changes, []);
  assert.deepEqual(x.comparison.hours_changes, []);
  assert.deepEqual(x.original_quality.hard_errors, []);
  assert.deepEqual(
    (x.alternate_quality ?? x.alternative_quality).hard_errors,
    [],
  );
}
const stages = [week.original, week.direct_edit, week.alternative.rosters].map(
  grid,
);
assert.equal(stages[0].length, 7);
assert.equal(stages[0][0][0], "AM front desk");
assert.equal(stages[1][0][0], "PM front desk");
assert.equal(week.direct_quality.hard_errors[0][2], "turnaround");
assert.equal(week.comparison.delta.changed_person_days, 6);
assert.equal(month.first_week_fixed_status, "INFEASIBLE");
assert.equal(month.changes.length, 17);
const data = {
  stages,
  weekly: [
    week.original_quality,
    week.direct_quality,
    week.alternative_quality,
  ].map(metrics),
  monthly: [month.original_quality, month.alternate_quality].map(metrics),
  changes: month.changes.map((c) => ({
    day: Number(c.date.slice(-2)),
    member: c.employee_id,
    before: cell(c.before),
    after: cell(c.after),
  })),
};
writeFileSync(
  new URL("../src/shift-examples.json", import.meta.url),
  JSON.stringify(data, null, 2) + "\n",
);
