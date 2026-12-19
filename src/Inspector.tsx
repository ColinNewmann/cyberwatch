import React, { useState } from "react";
import {
  argmax,
  classes,
  colors,
  count,
  leaf,
  pct,
  reason,
  type Explain,
  type Forest,
  type Model,
  type Report,
  type Row,
  type T,
} from "./core";
import { ChevronLeft, ChevronRight, ScanSearch } from "lucide-react";
export const shortFields = [
  "Dst port",
  "Duration · µs",
  "Fwd packets",
  "Bwd packets",
  "Fwd bytes",
  "Bwd bytes",
  "Fwd max · B",
  "Bwd max · B",
  "IAT mean · µs",
  "IAT std · µs",
  "Length mean · B",
  "Length std · B",
  "Fwd window",
  "Bwd window",
];
export function Inspector({
  r,
  report,
  forest,
  model,
  explain,
  reveal,
  t,
  move,
  baseline,
  comparison,
}: {
  r: Row;
  report: Report;
  forest: Forest;
  model: Model;
  explain: Explain;
  reveal: boolean;
  t: T;
  move: (k: number) => void;
  baseline: number[];
  comparison: { field: number; d: number }[];
}) {
  const [tab, change] = useState(0),
    [tree, choose] = useState(0);
  const path: number[] = [];
  const votes = forest.map((f) => argmax(leaf(f, r.x)));
  const out = leaf(forest[tree], r.x, path);
  const contrib = explain.values[r.id]
    .map((v, i) => ({ i, v }))
    .sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  const score = r.p[r.pred];
  return (
    <aside>
      <div className="panelTitle">
        <ScanSearch />
        <h2>{t("單筆檢視", "Inspector")}</h2>
        <code>#{String(r.id + 1).padStart(4, "0")}</code>
        <span className="spacer" />
        <button aria-label="Previous flow" onClick={() => move(-1)}>
          <ChevronLeft />
        </button>
        <button aria-label="Next flow" onClick={() => move(1)}>
          <ChevronRight />
        </button>
      </div>
      <div className="tabs">
        {[
          t("模型判斷", "Prediction"),
          t("決策樹", "Trees"),
          t("特徵", "Features"),
        ].map((s, i) => (
          <button
            key={s}
            className={tab === i ? "on" : ""}
            onClick={() => change(i)}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="detail">
        <div className="result">
          <strong style={{ color: colors[r.pred] }}>{classes[r.pred]}</strong>
          <code>{pct(score, 2)}</code>
        </div>
        <div className="sub">
          {t("資料集標籤", "Dataset label")}{" "}
          <span className={reveal && reason(r) !== "ok" ? "alert" : ""}>
            {reveal ? report.labels[r.tag] : t("未揭露", "Hidden")}
          </span>
        </div>
        {tab === 0 && (
          <>
            {comparison.length > 0 && (
              <div>
                <h3>
                  {t("框選 vs 其餘流量", "Selection vs rest")}
                  <small>KS distance</small>
                </h3>
                {comparison.map(({ field, d }) => (
                  <div
                    key={field}
                    className="bar shap"
                    title={report.fields[field]}
                  >
                    <span>{shortFields[field]}</span>
                    <div>
                      <b
                        style={{ background: "var(--lime)", width: pct(d, 3) }}
                      />
                    </div>
                    <code>{d.toFixed(3)}</code>
                  </div>
                ))}
                <p>
                  {t(
                    "分布差距最大的四項特徵，1 表示完全分離。",
                    "Top four distribution gaps. 1 means full separation.",
                  )}
                </p>
              </div>
            )}
            {model.name !== "baseline" && (
              <div className="comparison">
                <h3>{t("同筆對照 · 基準模型", "Same flow · baseline")}</h3>
                <div className="field">
                  <strong style={{ color: colors[argmax(baseline)] }}>
                    {classes[argmax(baseline)]}
                  </strong>
                  <code>{pct(Math.max(...baseline), 2)}</code>
                </div>
                <div className="field">
                  <span>Δ P({classes[r.pred]})</span>
                  <code>
                    {r.p[r.pred] >= baseline[r.pred] ? "+" : ""}
                    {((r.p[r.pred] - baseline[r.pred]) * 100).toFixed(2)} pp
                  </code>
                </div>
              </div>
            )}
            <h3>{t("類別機率", "Class probabilities")}</h3>
            {classes.map((s, i) => (
              <div className="bar" key={i}>
                <span>{s}</span>
                <div>
                  <b style={{ width: pct(r.p[i], 4), background: colors[i] }} />
                </div>
                <code>{pct(r.p[i])}</code>
              </div>
            ))}
            <h3>
              {t("各樹首選類別", "Tree preferences")}{" "}
              <small>
                {votes.filter((v) => v === r.pred).length} / {votes.length}{" "}
                {t("一致", "agree")}
              </small>
            </h3>
            <div className="votes">
              {votes.map((v, i) => (
                <button
                  key={i}
                  title={"Tree " + (i + 1) + " · " + classes[v]}
                  style={{ backgroundColor: colors[v] }}
                  onClick={() => {
                    choose(i);
                    change(1);
                  }}
                />
              ))}
            </div>
            {model.name === "baseline" ? (
              <>
                <h3>
                  TreeSHAP <small>{t("前五項 · 百分點", "Top 5 · pp")}</small>
                </h3>
                {contrib.slice(0, 5).map(({ v, i }) => (
                  <div key={i} title={report.fields[i]} className="bar shap">
                    <span>{shortFields[i]}</span>
                    <div>
                      <b
                        style={{
                          background: v > 0 ? "var(--lime)" : "#9895f7",
                          width:
                            (Math.abs(v) / Math.abs(contrib[0].v)) * 50 + "%",
                          left:
                            v > 0
                              ? "50%"
                              : 50 -
                                (Math.abs(v) / Math.abs(contrib[0].v)) * 50 +
                                "%",
                        }}
                      />
                    </div>
                    <code>
                      {v >= 0 ? "+" : ""}
                      {(v * 100).toFixed(2)}
                    </code>
                  </div>
                ))}
                <p>
                  {t("基準值", "Base")} {pct(explain.base[r.pred])} ·{" "}
                  {t(
                    "正值拉高預測類別的分數，負值拉低分數。",
                    "Positive values raise the predicted class score. Negative values lower it.",
                  )}
                </p>
              </>
            ) : (
              <p>
                {t(
                  "點色塊追蹤決策路徑，或切換到基準模型查看 TreeSHAP。",
                  "Select a tree to trace its path or switch to Baseline for TreeSHAP.",
                )}
              </p>
            )}
            <p>
              {t(
                "各類分數取 36 棵樹的葉節點機率平均值。",
                "Class scores average the leaf probabilities across 36 trees.",
              )}
            </p>
          </>
        )}
        {tab === 1 && (
          <>
            <h3>
              {t("判斷路徑", "Decision path")}
              <select
                aria-label="Tree"
                value={tree}
                onChange={(e) => choose(+e.target.value)}
              >
                {votes.map((v, i) => (
                  <option key={i} value={i}>
                    #{i + 1} · {classes[v]}
                  </option>
                ))}
              </select>
            </h3>
            {path.map((i) => {
              const [field, cut] = forest[tree][i];
              return (
                <div className="path" key={i}>
                  <small>
                    Node {i} · {report.fields[field]}
                  </small>
                  <code>
                    {r.x[field]} {r.x[field] <= cut ? "≤" : ">"} {cut}
                  </code>
                </div>
              );
            })}
            <strong style={{ color: colors[argmax(out)] }}>
              ↳ {classes[argmax(out)]} · {pct(Math.max(...out))}
            </strong>
          </>
        )}
        {tab === 2 && (
          <>
            {report.fields.map((field, i) => (
              <div
                className={
                  "field " + (model.columns.includes(i) ? "" : "muted")
                }
                key={i}
                title={field}
              >
                <span>{shortFields[i]}</span>
                <code>
                  {model.columns.includes(i) ? "" : "× "}
                  {count(r.x[i])}
                </code>
              </div>
            ))}
            <p>
              {t(
                "× 標示模型排除的欄位。PCA 使用基準模型的 14 個特徵。",
                "× marks excluded fields. PCA uses all 14 baseline features.",
              )}
            </p>
          </>
        )}
      </div>
    </aside>
  );
}
