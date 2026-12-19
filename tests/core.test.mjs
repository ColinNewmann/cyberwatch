import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  predict,
  playBatch,
  scenario,
  argmax,
  sum,
  estimate,
} from "../src/core.ts";
const read = (path) => JSON.parse(readFileSync(path + ".json", "utf8"));
const flows = read("public/flows"),
  report = read("public/report"),
  shap = read("public/explain");
const base = read("public/baseline");
test("selection, batches, last partial batch and label independence", () => {
  const ids = scenario(flows, "mix");
  assert.equal(
    scenario(flows, "attack").length + scenario(flows, "normal").length,
    ids.length,
  );
  const run = (items, i) => playBatch(items, ids, i, 10, base, report.target);
  assert.deepEqual(
    run(flows, 0).map((r) => r.p),
    run(
      flows.map((f) => ({ ...f, tag: 0 })),
      0,
    ).map((r) => r.p),
  );
  assert.equal(run(flows, ids.length - 1).length, 1);
  assert.equal(run(flows, 10)[0].seq, 11);
});
test("all baseline SHAP contributions reconstruct the winning probability", () => {
  flows.forEach((f, i) => {
    const p = predict(base, f.x),
      j = argmax(p);
    assert.ok(Math.abs(p[j] - shap.base[j] - sum(shap.values[i])) < 1e-6);
  });
});
test("model integrity & count conservation", () => {
  for (const m of report.models) {
    const forest = read("public/" + m.name);
    assert.equal(forest.length, 36);
    assert.ok(forest.flat().every(([f]) => f === -1 || m.columns.includes(f)));
    assert.equal(sum(m.test.cm.map(sum)), report.audit.split[2]);
    const v = estimate(m.test, 0, 1e6, 0.01);
    assert.equal(v.hits + v.noise, 1e6);
  }
});
test(
  "Python and browser agree across all forests and replay rows",
  { skip: !existsSync("data/parity.json") },
  () => {
    for (const [name, truth] of Object.entries(read("data/parity"))) {
      const model = read("public/" + name);
      flows.forEach(({ x }, i) => {
        const p = predict(model, x);
        assert.equal(argmax(p), argmax(truth[i]));
        p.forEach((score, j) =>
          assert.ok(Math.abs(score - truth[i][j]) < 1e-10),
        );
      });
    }
  },
);
