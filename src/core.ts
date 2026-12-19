export type Forest = number[][][];
export type Flow = { x: number[]; tag: number; pc: number[] };
export type Row = Flow & {
  id: number;
  seq: number;
  p: number[];
  pred: number;
  truth: number;
};
export type Metrics = {
  cm: number[][];
  f1: number;
  sweep: number[][];
  reliability: number[][];
  brier: number;
  variants: number[][];
};
export type Model = {
  name: string;
  columns: number[];
  held: number;
  n: number;
  test: Metrics;
  validation: Metrics;
  bot: number[];
};
export type Report = {
  fields: string[];
  labels: string[];
  target: number[];
  models: Model[];
  seed: number;
  audit: {
    raw: number;
    excluded: number;
    invalid: number;
    eligible: number[];
    sampled: number;
    split: number[];
    supports: number[][];
    pca: number[];
    sha256: string;
  };
};
export type Explain = { base: number[]; values: number[][] };
export type T = (zh: string, en: string) => string;
export const classes = ["Normal", "DDoS / DoS", "Port Scan", "Brute Force"];
export const colors = ["#71bdb4", "#f7ae60", "#b59afa", "#7fa9ff"];
export const sum = (a: number[]) => a.reduce((v, n) => v + n, 0);
export const count = (v: number) =>
  v.toLocaleString("en-US", { maximumFractionDigits: 2 });
export const pct = (v: number, d = 1) =>
  Number.isFinite(v) ? (v * 100).toFixed(d) + "%" : "—";
export const argmax = (p: number[]) => p.indexOf(Math.max(...p));
// Maximum gap between two empirical CDFs. Advance equal values together.
export function compareSubset(rows: Row[], brush: Set<number>) {
  const a = rows.filter((r) => brush.has(r.id)).length,
    b = rows.length - a;
  if (!a || !b) return [];
  return rows[0].x
    .map((_, field) => {
      const sorted = [...rows].sort((u, v) => u.x[field] - v.x[field]);
      let left = 0,
        right = 0,
        d = 0;
      for (let j = 0; j < sorted.length; j++) {
        if (brush.has(sorted[j].id)) left++;
        else right++;
        if (sorted[j + 1]?.x[field] !== sorted[j].x[field])
          d = Math.max(d, Math.abs(left / a - right / b));
      }
      return { field, d };
    })
    .sort((u, v) => v.d - u.d);
}
export const reason = (r: Row) =>
  r.pred === r.truth
    ? "ok"
    : r.truth === 0
      ? "fp"
      : r.pred === 0
        ? "fn"
        : "other";
export function leaf(tree: number[][], x: number[], path?: number[]) {
  let i = 0;
  while (tree[i][0] >= 0) {
    path?.push(i);
    const [field, cut, l, r] = tree[i];
    i = Math.fround(x[field]) <= cut ? l : r;
  }
  return tree[i].slice(1);
}
// Match sklearn's mean of leaf distributions, not a vote of winning classes.
export function predict(forest: Forest, x: number[]) {
  const p = [0, 0, 0, 0];
  for (const tree of forest) leaf(tree, x).forEach((v, i) => (p[i] += v));
  return p.map((v) => v / forest.length);
}
export function playBatch(
  flows: Flow[],
  ids: number[],
  start: number,
  size: number,
  forest: Forest,
  target: number[],
): Row[] {
  return ids.slice(start, start + size).map((id, j) => {
    const flow = flows[id],
      p = predict(forest, flow.x);
    return {
      ...flow,
      id,
      seq: start + j + 1,
      p,
      pred: argmax(p),
      truth: target[flow.tag],
    };
  });
}
export function scenario(flows: Flow[], mode: string) {
  return flows.flatMap((r, i) =>
    mode === "mix" || (mode === "normal") === (r.tag === 0) ? [i] : [],
  );
}
export function estimate(m: Metrics, t: number, volume: number, base: number) {
  const good = sum(m.cm[0]),
    bad = sum(m.cm.map(sum)) - good;
  const [tp, fp] = m.sweep[t];
  const hits = (volume * base * tp) / bad,
    noise = (volume * (1 - base) * fp) / good;
  return {
    hits,
    noise,
    miss: volume * base - hits,
    ppv: hits / (hits + noise),
  };
}
export async function get<T>(file: string): Promise<T> {
  const local = (window as Window & { cyberwatchData?: Record<string, T> })
    .cyberwatchData;
  if (local) return local[file];
  const res = await fetch("./" + file + ".json");
  if (!res.ok) throw new Error(file + " · " + res.status);
  return res.json();
}
