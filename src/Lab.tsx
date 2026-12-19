import React, { useState } from "react";
import {
  classes,
  colors,
  count,
  estimate,
  pct,
  sum,
  type Model,
  type Report,
  type T,
} from "./core";
import { ArrowUpRight } from "lucide-react";
export function modelName(m: Model, r: Report, t: T) {
  return m.held > 0
    ? t("留出 ", "Hold out ") + r.labels[m.held]
    : (
        {
          baseline: t("基準模型", "Baseline"),
          "port-only": t("僅目的埠", "Port only"),
          "no-port": t("無目的埠", "No port"),
          "no-window": t("無 TCP 視窗", "No TCP window"),
        } as Record<string, string>
      )[m.name];
}
type Props = { model: Model; r: Report; t: T };
export function Lab({
  model,
  r,
  t,
  run,
}: { run: (i: number, j?: number) => void } & Props) {
  const [chosen, pick] = useState(r.models.indexOf(model));
  const view = r.models[chosen];
  return (
    <div className="document">
      <div className="paper">
        <h1>{t("泛化實驗", "Generalization lab")}</h1>
        <p>
          {t(
            "九組模型使用同一批測試資料。每格顯示該子類別的召回率，外框標出訓練時留出的攻擊變種。",
            "All nine models use the same test set. Each cell shows recall for a subtype. Outlines mark variants held out of training.",
          )}
        </p>
        <div className="overflow">
          <table className="matrix">
            <thead>
              <tr>
                <th>{t("訓練設定", "Training")}</th>
                <th>Macro F1</th>
                {[
                  "Normal",
                  "DDoS",
                  "Hulk",
                  "GoldenEye",
                  "Slowloris",
                  "SlowHTTP",
                  "Scan",
                  "FTP",
                  "SSH",
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {r.models.map((a, i) => (
                <tr key={a.name} className={i === chosen ? "selected" : ""}>
                  <td>
                    <button onClick={() => pick(i)}>
                      {modelName(a, r, t)}
                    </button>
                  </td>
                  <td>{pct(a.test.f1, 2)}</td>
                  {a.test.variants.map((row, j) => {
                    const v = row[r.target[j]] / sum(row);
                    return (
                      <td key={j}>
                        <button
                          title={
                            r.labels[j] +
                            " · " +
                            row[r.target[j]] +
                            " / " +
                            sum(row)
                          }
                          onClick={() => run(i, j)}
                          style={{
                            background:
                              v > 0.9
                                ? "rgba(98,192,166," +
                                  (0.09 + (v - 0.9) * 2.5) +
                                  ")"
                                : "rgba(245,133,84," +
                                  (0.14 + 0.42 * (1 - v)) +
                                  ")",
                            outline:
                              j === a.held ? "1px solid var(--lime)" : "",
                          }}
                        >
                          {pct(v)}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          {t(
            "選列名查看完整混淆矩陣，點色格用該模型回放該子類別的展示樣本。",
            "Select a row name for metrics or a cell to replay its demonstration subset.",
          )}
        </p>
        <div className="halves">
          <section>
            <h2>
              {modelName(view, r, t)} · {t("混淆矩陣", "Confusion matrix")}
            </h2>
            <p>
              {t(
                "列為標籤，欄為預測。",
                "Rows are labels, columns are predictions.",
              )}{" "}
              n = {count(sum(view.test.cm.map(sum)))}
            </p>
            <table className="cm">
              <thead>
                <tr>
                  <th></th>
                  {["Normal", "DoS", "Scan", "Brute"].map((v) => (
                    <th key={v}>{v}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {view.test.cm.map((row, i) => (
                  <tr key={i}>
                    <td>{classes[i]}</td>
                    {row.map((n, j) => (
                      <td
                        key={j}
                        style={{
                          color:
                            i === j ? colors[i] : n ? "#ff987a" : "#737882",
                        }}
                      >
                        {count(n)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <button className="primary" onClick={() => run(chosen)}>
              {t("套用至混合回放", "Replay mixed sample")} <ArrowUpRight />
            </button>
          </section>
          <section>
            <h2>
              {t("機率可靠度", "Reliability")} · {modelName(view, r, t)}
            </h2>
            <p>
              Brier {view.test.brier.toFixed(4)} · ECE{" "}
              {pct(
                sum(
                  view.test.reliability.map(([n, c, a]) => n * Math.abs(c - a)),
                ) / r.audit.split[2],
                3,
              )}
            </p>
            <div className="field">
              <span>n</span>
              <span>{t("平均最高分", "Avg. confidence")}</span>
              <span>{t("觀察正確率", "Accuracy")}</span>
            </div>
            {view.test.reliability.map(([n, c, a], i) => (
              <div className="field" key={i}>
                <code>{count(n)}</code>
                <code>{pct(c)}</code>
                <code>{pct(a)}</code>
              </div>
            ))}
            <h3>Bot · {t("類別外測試", "Out-of-class test")}</h3>
            <p>
              {t("四類強制分類結果", "Forced predictions")} ·{" "}
              {view.bot.map((n, i) => classes[i] + " " + n).join(" / ")}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
export function Simulator({ model, r, t }: Props) {
  const [log, base] = useState(-1),
    [threshold, change] = useState(50),
    [volume, set] = useState(1000000),
    [capacity, cap] = useState(200),
    [cost, weight] = useState(100);
  const prevalence = 10 ** log / 100;
  const price = (v: ReturnType<typeof estimate>) => v.noise + v.miss * cost;
  const prices = model.validation.sweep.map((_, i) =>
    price(estimate(model.validation, i, volume, prevalence)),
  );
  const opt = prices.indexOf(Math.min(...prices));
  const v = estimate(model.test, threshold, volume, prevalence);
  function slider(
    label: string,
    min: number,
    max: number,
    step: number,
    value: number,
    set: (v: number) => void,
    show = count(value),
  ) {
    return (
      <label className="slider">
        {label}
        <code>{show}</code>
        <input
          aria-label={label}
          type="range"
          {...{ min, max, step, value }}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
    );
  }
  return (
    <div className="document">
      <div className="paper">
        <h1>{t("告警決策模擬", "Alert simulator")}</h1>
        <p>
          {modelName(model, r, t)} ·{" "}
          {t(
            "模擬器固定各閾值在測試集上的偵測率與誤報率，依每日流量和攻擊比例估算告警數。每筆流量最多觸發一則告警。",
            "Daily estimates use the test detection and false positive rates at the selected threshold. Each flow can trigger one alert.",
          )}
        </p>
        <div className="halves">
          <section>
            {slider(
              t("每日 Flow", "Daily flows"),
              10000,
              5000000,
              10000,
              volume,
              set,
            )}
            {slider(
              t("攻擊比例", "Attack prevalence"),
              -3,
              1,
              0.1,
              log,
              base,
              pct(prevalence, 4),
            )}
            {slider(
              t("閾值 · 1 − P(Normal)", "Threshold · 1 − P(Normal)"),
              0,
              100,
              1,
              threshold,
              change,
              pct(threshold / 100, 0),
            )}
            {slider(
              t("每日審閱量", "Review budget"),
              0,
              5000,
              50,
              capacity,
              cap,
            )}
            {slider(
              t("漏報成本 / 誤報成本", "Miss / false alarm cost"),
              1,
              1000,
              1,
              cost,
              weight,
            )}
            <button className="primary" onClick={() => change(opt)}>
              {t("套用驗證集最低成本閾值", "Apply validation cost minimum")} ·{" "}
              {pct(opt / 100, 0)}
            </button>
          </section>
          <section>
            <h2>{t("預期告警精確率", "Expected precision")}</h2>
            <div className="big">{pct(v.ppv, 2)}</div>
            <div className="ratio">
              <b style={{ width: pct(v.ppv || 0, 4) }} />
            </div>
            {[
              [t("正確告警", "True alerts"), v.hits],
              [t("誤報", "False alerts"), v.noise],
              [t("漏報", "Missed flows"), v.miss],
              [
                t("當日未處理", "Unreviewed"),
                Math.max(0, v.hits + v.noise - capacity),
              ],
              [t("相對成本", "Relative cost"), price(v)],
            ].map(([k, n]) => (
              <div className="field" key={k}>
                <span>{k}</span>
                <code>{count(+n)}</code>
              </div>
            ))}
            <p>
              {t(
                "相對成本 = 誤報數 ＋ 漏報數 × 漏報成本權重。超過每日審閱量的告警計入當日未處理數。",
                "Relative cost = false alerts + misses × miss weight. Alerts above the daily review budget count as unreviewed.",
              )}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
export function About({ r, t }: { r: Report; t: T }) {
  const a = r.audit;
  return (
    <div className="document">
      <div className="paper about">
        <h1>
          CIC-IDS2017 <small> / MachineLearningCSV</small>
        </h1>
        <p>
          {t(
            "每筆紀錄是一條雙向流量。瀏覽器逐筆執行 36 棵決策樹，揭露標籤後即可比對預測與資料集分類。",
            "Each record represents a bidirectional flow. Your browser evaluates 36 trees per flow. Reveal labels to compare predictions with dataset classes.",
          )}
        </p>
        <h3>Seed {r.seed} · Random Forest</h3>
        {[
          [t("原始筆數", "Raw records"), a.raw],
          [t("範圍外", "Out of scope"), a.excluded],
          [t("欄位無效", "Invalid features"), a.invalid],
          [t("抽樣含 Bot", "Sample incl. Bot"), a.sampled],
          ["Train / Validation / Test", a.split.map(count).join(" / ")],
          ["PCA · PC1 / PC2", a.pca.map((n) => pct(n)).join(" / ")],
        ].map(([k, n]) => (
          <div className="field" key={k}>
            <span>{k}</span>
            <code>{typeof n === "number" ? count(n) : n}</code>
          </div>
        ))}
        <p>
          {t(
            "每種攻擊最多抽取 10,000 筆，正常流量最多 60,000 筆。系統依 14 個 float32 特徵的雜湊值分組，將特徵完全相同的紀錄分到同一集合。Bot 另行測試。",
            "The sample includes up to 10,000 flows per attack and 60,000 normal flows. Hashing all 14 float32 features keeps identical vectors in the same split. Bot flows form a separate test.",
          )}
        </p>
        <p>{r.fields.join(" · ")}</p>
        <h3>{t("測試集與回放樣本", "Test set and replay sample")}</h3>
        <p>
          {t(
            "模型實驗使用全部 19,205 筆測試紀錄。工作區從中分層抽取 2,860 筆，依固定的隨機順序回放。下方 DistriNet 研究分析了原始資料的流量切分、標註方式與 DoS Hulk 模擬過程。",
            "Experiments use all 19,205 test flows. The workspace replays a stratified sample of 2,860 in a fixed shuffled order. The DistriNet study below examines flow segmentation, labeling and the DoS Hulk simulation.",
          )}
        </p>
        <a
          href="https://www.unb.ca/cic/datasets/ids-2017.html"
          target="_blank"
          rel="noreferrer"
        >
          Sharafaldin, Lashkari & Ghorbani · ICISSP 2018 ↗
        </a>
        　
        <a
          href="https://intrusion-detection.distrinet-research.be/WTMC2021/extended_doc.html"
          target="_blank"
          rel="noreferrer"
        >
          DistriNet · WTMC 2021 ↗
        </a>
      </div>
    </div>
  );
}
