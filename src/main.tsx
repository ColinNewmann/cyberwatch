import React, { useState, useEffect, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  FlaskConical,
  SlidersHorizontal,
  Database,
  Play,
  Pause,
  StepForward,
  RotateCcw,
  Eye,
  EyeOff,
  ChevronsRight,
  ArrowDownUp,
} from "lucide-react";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";
import {
  classes,
  colors,
  count,
  pct,
  get,
  playBatch,
  predict,
  reason,
  scenario,
  type Flow,
  type Report,
  type Row,
  type Forest,
  type Explain,
  type T,
} from "./core";
import { Inspector } from "./Inspector";
import { compareSubset } from "./core";
import { MapPlot, Tracks } from "./Charts";
import { Lab, Simulator, About, modelName } from "./Lab";

function App({
  flows,
  r,
  explain,
  first,
}: {
  flows: Flow[];
  r: Report;
  explain: Explain;
  first: Forest;
}) {
  const [en, english] = useState(false),
    [page, nav] = useState(0);
  const t: T = (zh, enText) => (en ? enText : zh);
  const [run, update] = useState({ index: 0, forest: first }),
    [mode, scenarioMode] = useState("mix");
  const [busy, load] = useState(false),
    [error, fail] = useState("");
  const model = r.models[run.index];
  const [batch, size] = useState(500),
    [playing, auto] = useState(false),
    [limit, advance] = useState(500);
  const [reveal, toggle] = useState(false),
    [actual, colorBy] = useState(false);
  const [id, focus] = useState(0),
    [filter, filterBy] = useState("all"),
    [brush, brushBy] = useState<Set<number> | null>(null);
  const [sort, order] = useState(false),
    [epoch, resetPlot] = useState(0);
  const table = useRef<HTMLDivElement>(null);
  const ids = useMemo(
    () =>
      mode.startsWith("v")
        ? flows.flatMap((f, i) => (f.tag === +mode.slice(1) ? [i] : []))
        : scenario(flows, mode),
    [mode, flows],
  );
  const rows = useMemo(
    () => playBatch(flows, ids, 0, limit, run.forest, r.target),
    [ids, limit, run, flows, r],
  );
  const atEnd = rows.length === ids.length;
  const alerts = rows.filter((a) => a.pred !== 0).length;
  const picked = rows.find((a) => a.id === id) ?? rows[0];
  const comparison = useMemo(
    () => (brush ? compareSubset(rows, brush).slice(0, 4) : []),
    [brush, rows],
  );
  const filtered = rows.filter(
    (a) =>
      (!brush || brush.has(a.id)) &&
      (filter === "all" ||
        (filter === "alert"
          ? a.pred !== 0
          : filter === "wrong"
            ? reason(a) !== "ok"
            : reason(a) === filter)),
  );
  if (sort) filtered.sort((a, b) => b.p[b.pred] - a.p[a.pred]);
  const [viewStart, scroll] = useState(0);
  function resetFilters() {
    filterBy("all");
    brushBy(null);
    resetPlot((k) => k + 1);
    scroll(0);
    table.current?.scrollTo(0, 0);
  }
  function select(row: Row) {
    focus(row.id);
  }
  function center(i: number) {
    if (i >= 0 && table.current)
      table.current.scrollTop = Math.max(
        0,
        i * 30 - table.current.clientHeight / 2 + 42,
      );
  }
  function locate(row: Row) {
    const i = filtered.findIndex((a) => a.id === row.id);
    if (i < 0) {
      resetFilters();
      order(false);
      requestAnimationFrame(() => center(row.seq - 1));
    } else center(i);
    select(row);
  }
  function move(k: number) {
    const i = filtered.findIndex((a) => a.id === picked.id);
    if (filtered.length)
      locate(
        filtered[(Math.max(i, 0) + k + filtered.length) % filtered.length],
      );
  }
  function rewind(next = mode) {
    auto(false);
    scenarioMode(next);
    resetFilters();
    order(false);
    advance(batch);
    focus(-1);
    if (!next.startsWith("v")) {
      toggle(false);
      colorBy(false);
    }
  }
  async function activate(index: number, tag?: number) {
    auto(false);
    load(true);
    fail("");
    try {
      const forest = await get<Forest>(r.models[index].name);
      update({ index, forest });
      if (page === 1) {
        nav(0);
        rewind(tag === undefined ? "mix" : "v" + tag);
        toggle(true);
      } else resetFilters();
    } catch (e) {
      fail(String(e));
    } finally {
      load(false);
    }
  }
  useEffect(() => {
    if (atEnd) auto(false);
    if (!playing || atEnd) return;
    const key = setInterval(
      () => advance((n) => Math.min(ids.length, n + batch)),
      1200,
    );
    return () => clearInterval(key);
  }, [playing, atEnd, ids, batch]);
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "zh-Hant";
  }, [en]);
  useEffect(() => {
    if (page === 0) {
      scroll(0);
      table.current?.scrollTo(0, 0);
    }
  }, [page, filter, brush, sort]);
  function switchTab(i: number) {
    nav(i);
    auto(false);
    if (i !== page) resetFilters();
  }
  const options = [
    ["all", t("全部", "All")],
    ["alert", t("告警", "Alerts")],
    ...(reveal
      ? [
          ["wrong", t("所有錯誤", "Errors")],
          ["fp", t("誤報", "FP")],
          ["fn", t("漏報", "FN")],
          ["other", t("攻擊誤分類", "Wrong family")],
          ["ok", t("正確", "Correct")],
        ]
      : []),
  ];
  return (
    <div className="app">
      <header>
        <div className="brand">
          <img src="./mark.svg" alt="" />
          CyberWatch
        </div>
        <nav>
          {[
            <Activity />,
            <FlaskConical />,
            <SlidersHorizontal />,
            <Database />,
          ].map((icon, i) => (
            <button
              disabled={busy}
              key={i}
              className={i === page ? "on" : ""}
              onClick={() => switchTab(i)}
            >
              {icon}
              {
                [
                  t("流量工作區", "Workspace"),
                  t("模型實驗", "Experiments"),
                  t("告警模擬", "Simulator"),
                  t("資料集", "Dataset"),
                ][i]
              }
            </button>
          ))}
        </nav>
        <div className="spacer" />
        <small className="source">CIC-IDS2017</small>
        <button className="lang" onClick={() => english(!en)}>
          {en ? "繁中" : "EN"}
        </button>
      </header>
      {error && <div role="alert">{error}</div>}
      {page === 0 && (
        <>
          <div className="toolbar">
            <button
              className="primary"
              disabled={atEnd || busy}
              onClick={() => auto(!playing)}
            >
              {playing ? <Pause /> : <Play />}
              {playing ? t("暫停", "Pause") : t("播放", "Play")}
            </button>
            <button
              disabled={atEnd || busy}
              onClick={() => {
                auto(false);
                advance((n) => Math.min(n + batch, ids.length));
              }}
            >
              <StepForward />
              {t("下一批", "Next")}
            </button>
            <button
              title={t("回到首批", "Return to first batch")}
              aria-label="Reset"
              onClick={() => rewind()}
            >
              <RotateCcw />
            </button>
            <span className="divider" />
            <select
              aria-label="Scenario"
              value={mode}
              onChange={(e) => rewind(e.target.value)}
            >
              <option value="mix">{t("混合流量", "Mixed")}</option>
              <option value="normal">{t("正常流量", "Normal")}</option>
              <option value="attack">{t("攻擊流量", "Attacks")}</option>
              {mode.startsWith("v") && (
                <option value={mode}>{r.labels[+mode.slice(1)]}</option>
              )}
            </select>
            <select
              aria-label="Batch size"
              value={batch}
              onChange={(e) => size(+e.target.value)}
            >
              {[10, 50, 100, 250, 500, 1000].map((v) => (
                <option key={v} value={v}>
                  {v}
                  {t(" 筆 / 批", " / batch")}
                </option>
              ))}
            </select>
            <select
              aria-label="Model"
              value={run.index}
              disabled={busy}
              onChange={(e) => activate(+e.target.value)}
            >
              {r.models.map((m, i) => (
                <option value={i} key={m.name}>
                  RF · {modelName(m, r, t)}
                </option>
              ))}
            </select>
            <div className="spacer" />
            {reveal && (
              <select
                aria-label="Color by"
                value={+actual}
                onChange={(e) => colorBy(!!+e.target.value)}
              >
                <option value={0}>{t("預測著色", "Prediction")}</option>
                <option value={1}>{t("標籤著色", "Labels")}</option>
              </select>
            )}
            <button
              className={reveal ? "lit" : ""}
              onClick={() => {
                if (mode.startsWith("v")) rewind("mix");
                else {
                  toggle(!reveal);
                  colorBy(false);
                  filterBy("all");
                }
              }}
            >
              {reveal ? <EyeOff /> : <Eye />}
              {reveal
                ? t("隱藏標籤", "Hide labels")
                : t("揭露標籤", "Reveal labels")}
            </button>
          </div>
          <main>
            <MapPlot
              key={epoch}
              {...{ rows, current: picked, select: locate, t, actual, brush }}
              onBrush={(s) => {
                brushBy(s);
                filterBy("all");
                auto(false);
              }}
            />
            <Inspector
              {...{
                r: picked,
                report: r,
                forest: run.forest,
                model,
                explain,
                t,
                reveal,
                move,
                baseline: predict(first, picked.x),
                comparison,
              }}
            />
            <section className="events">
              <div className="panelTitle">
                <h2>{t("流量紀錄", "Flows")}</h2>
                <code>{count(filtered.length)}</code>
                <div className="spacer" />
                <select
                  aria-label="Filter"
                  value={filter}
                  onChange={(e) => {
                    const v = e.target.value;
                    filterBy(v);
                    const hit = rows.find(
                      (a) =>
                        (!brush || brush.has(a.id)) &&
                        (v === "all" ||
                          (v === "alert"
                            ? a.pred !== 0
                            : v === "wrong"
                              ? reason(a) !== "ok"
                              : reason(a) === v)),
                    );
                    if (hit) focus(hit.id);
                  }}
                >
                  {options.map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div
                className="scroll"
                ref={table}
                onScroll={(e) =>
                  scroll(
                    Math.max(0, Math.floor(e.currentTarget.scrollTop / 30) - 3),
                  )
                }
              >
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Flow ID</th>
                      <th>Dur. µs</th>
                      <th>Fwd / Bwd</th>
                      <th>Bytes</th>
                      <th>{t("預測", "Prediction")}</th>
                      <th>
                        <button
                          className={sort ? "lit" : ""}
                          onClick={() => order(!sort)}
                        >
                          {t("分數", "Score")}
                          <ArrowDownUp />
                        </button>
                      </th>
                      {reveal && <th>{t("標籤", "Label")}</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {viewStart > 0 && <tr style={{ height: viewStart * 30 }} />}
                    {filtered.slice(viewStart, viewStart + 48).map((a) => (
                      <tr
                        key={a.id}
                        className={a.id === picked.id ? "selected" : ""}
                        onClick={() => select(a)}
                      >
                        <td>{a.seq}</td>
                        <td>#{String(a.id + 1).padStart(4, "0")}</td>
                        <td>{count(a.x[1])}</td>
                        <td>
                          {a.x[2]} / {a.x[3]}
                        </td>
                        <td>{count(a.x[4] + a.x[5])}</td>
                        <td style={{ color: colors[a.pred] }}>
                          {classes[a.pred]}
                        </td>
                        <td>{pct(a.p[a.pred], 2)}</td>
                        {reveal && (
                          <td className={reason(a) === "ok" ? "" : "alert"}>
                            {r.labels[a.tag]}
                          </td>
                        )}
                      </tr>
                    ))}
                    {viewStart + 48 < filtered.length && (
                      <tr
                        style={{
                          height: (filtered.length - viewStart - 48) * 30,
                        }}
                      />
                    )}
                  </tbody>
                </table>
                {!filtered.length && (
                  <p>
                    {t(
                      "目前範圍內無符合紀錄。",
                      "No matching flows in this selection.",
                    )}
                  </p>
                )}
              </div>
            </section>
          </main>
          <Tracks {...{ rows, current: picked, select: locate, t, actual }} />
          <footer>
            <span className="lit">
              <ChevronsRight />
              {count(rows.length)} / {count(ids.length)}
            </span>
            <span>
              {alerts} {t("預測告警", "predicted alerts")}
            </span>
            {reveal && (
              <span>
                {rows.filter((a) => a.pred !== a.truth).length}{" "}
                {t("分類錯誤", "errors")}
              </span>
            )}
            <div className="spacer" />
            <span>
              {t("抽樣回放 · 依洗牌後序號排列", "Sample replay · shuffled order")}
            </span>
            <span>
              {busy ? "…" : "RF × 36"} · {t("瀏覽器推論", "Local inference")}
            </span>
          </footer>
        </>
      )}
      {page === 1 && <Lab {...{ model, r, t, run: activate }} />}
      {page === 2 && <Simulator {...{ model, r, t }} />}
      {page === 3 && <About {...{ r, t }} />}
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
Promise.all([
  get<Flow[]>("flows"),
  get<Report>("report"),
  get<Explain>("explain"),
  get<Forest>("baseline"),
])
  .then(([flows, r, explain, first]) =>
    root.render(<App {...{ flows, r, explain, first }} />),
  )
  .catch((error) =>
    root.render(<p>CyberWatch · {String(error)} · 請確認資料檔與網站路徑。</p>),
  );
