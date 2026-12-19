import React, { useState, useLayoutEffect, useRef } from "react";
import { classes, colors, count, pct, type Row, type T } from "./core";
import { Crosshair, Maximize2, Undo2 } from "lucide-react";

type Props = {
  rows: Row[];
  current: Row;
  select: (row: Row) => void;
  t: T;
  actual: boolean;
};
function useBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, set] = useState({ width: 700, height: 300 });
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([e]) => set(e.contentRect));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return { ref, width: size.width, height: size.height };
}
export function MapPlot({
  rows,
  current,
  select,
  t,
  actual,
  onBrush,
  brush,
}: {
  onBrush: (s: Set<number> | null) => void;
  brush: Set<number> | null;
} & Props) {
  const { ref, width: w, height: h } = useBox();
  const [pc, setPC] = useState(false);
  const [hover, highlight] = useState<Row>();
  const [start, begin] = useState<number[]>(),
    [end, finish] = useState<number[]>();
  const [zoom, setZoom] = useState(false);
  const list = zoom && brush ? rows.filter((r) => brush.has(r.id)) : rows;
  const xs = list.map((r) => (pc ? r.pc[0] : Math.log10(1 + r.x[1])));
  const ys = list.map((r) => (pc ? r.pc[1] : Math.log10(1 + r.x[4] + r.x[5])));
  const domain = (v: number[], d: number) => {
    if (!pc && !zoom) return [0, d];
    const lo = Math.min(...v),
      hi = Math.max(...v),
      pad = Math.max(0.1, (hi - lo) * 0.04);
    return [lo - pad, hi + pad];
  };
  const [xl, xh] = domain(xs, 8.2),
    [yl, yh] = domain(ys, Math.max(5, Math.ceil(Math.max(...ys))));
  const X = (val: number) => 55 + ((w - 77) * (val - xl)) / (xh - xl);
  const Y = (val: number) => h - 37 - ((h - 57) * (val - yl)) / (yh - yl);
  const pts = list.map((r, i) => ({ r, x: X(xs[i]), y: Y(ys[i]) }));
  const focus = pts.find((p) => p.r.id === (hover || current).id);
  const ticks = (a: number, b: number, n: number) => {
    if (pc || zoom)
      return Array.from({ length: n + 1 }, (_, i) => a + (i * (b - a)) / n);
    const step = Math.max(1, Math.round(b / n));
    return Array.from({ length: Math.floor(b / step) + 1 }, (_, i) =>
      i ? Math.log10(1 + 10 ** (i * step)) : 0,
    );
  };
  const format = (x: number) =>
    pc
      ? x.toFixed(1)
      : Intl.NumberFormat("en", {
          notation: "compact",
          maximumFractionDigits: 1,
        }).format(Math.max(0, 10 ** x - 1));
  const pos = (e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };
  const hit = ([x, y]: number[]) => {
    let best: Row | undefined,
      dist = 100;
    for (const p of pts) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < dist) {
        best = p.r;
        dist = d;
      }
    }
    return best;
  };
  function release(e: React.PointerEvent) {
    if (!start) return;
    const [x, y] = pos(e),
      [a, b] = start;
    if (Math.hypot(x - a, y - b) < 5) {
      const r = hit([x, y]);
      if (r) select(r);
    } else {
      const matches = pts.filter(
        (p) => (p.x - x) * (p.x - a) <= 0 && (p.y - y) * (p.y - b) <= 0,
      );
      if (matches.length) {
        onBrush(new Set(matches.map((p) => p.r.id)));
        select(matches[0].r);
      }
    }
    begin(undefined);
    finish(undefined);
    highlight(undefined);
  }
  function clear() {
    setZoom(false);
    onBrush(null);
  }
  return (
    <section className="plot">
      <div className="panelTitle">
        <h2>{t("流量分布", "Flow space")}</h2>
        <div className="segment">
          {["Features", "PCA"].map((label, j) => (
            <button
              key={label}
              className={pc === !!j ? "active" : ""}
              onClick={() => {
                setPC(!!j);
                clear();
              }}
            >
              {j ? label : t("特徵", label)}
            </button>
          ))}
        </div>
        <div className="spacer" />
        {brush ? (
          <>
            <button onClick={() => setZoom(!zoom)}>
              <Maximize2 />
              {zoom ? t("全圖", "Fit") : t("放大", "Zoom")} · {brush.size}
            </button>
            <button onClick={clear}>
              <Undo2 />
              {t("清除", "Clear")}
            </button>
          </>
        ) : (
          <small>
            <Crosshair />
            {t("拖曳框選 · 點選檢視", "Drag to select · Click to inspect")}
          </small>
        )}
      </div>
      <div className="space" ref={ref}>
        <svg
          width={w}
          height={h}
          style={{ touchAction: "none", cursor: "crosshair" }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            begin(pos(e));
            finish(pos(e));
            highlight(undefined);
          }}
          onPointerMove={(e) => {
            if (start) finish(pos(e));
            else highlight(hit(pos(e)));
          }}
          onPointerUp={release}
          onPointerLeave={() => highlight(undefined)}
          onPointerCancel={() => begin(undefined)}
        >
          {ticks(xl, xh, Math.max(3, Math.floor(w / 108))).map((v, i) => (
            <g key={i}>
              <line x1={X(v)} x2={X(v)} y1={18} y2={h - 35} />
              <text x={X(v)} y={h - 20} textAnchor="middle">
                {format(v)}
              </text>
            </g>
          ))}
          {ticks(yl, yh, Math.max(2, Math.floor(h / 56))).map((v, i) => (
            <g key={i}>
              <line x1={53} x2={w - 19} y1={Y(v)} y2={Y(v)} />
              <text x={45} y={Y(v) + 4} textAnchor="end">
                {format(v)}
              </text>
            </g>
          ))}
          <text x={12} y={11}>
            {pc ? "PC 2" : "Σ bytes · log₁₀(1 + y)"}
          </text>
          <text x={w / 2} y={h - 4} textAnchor="middle">
            {pc ? "PC 1" : "Flow Duration (µs)  ·  log₁₀(1 + x)"}
          </text>
          {pts.map(({ r, x, y }) => (
            <circle
              key={r.id}
              cx={x}
              cy={y}
              r={list.length > 1500 ? 2.2 : 2.85}
              fill={colors[actual ? r.truth : r.pred]}
              opacity={brush && !brush.has(r.id) ? 0.12 : 0.77}
            />
          ))}
          {focus && (
            <g className="cursor">
              <line x1={focus.x} x2={focus.x} y1={15} y2={h - 34} />
              <line x1={53} x2={w - 19} y1={focus.y} y2={focus.y} />
              <circle
                cx={focus.x}
                cy={focus.y}
                r={7}
                fill="none"
                stroke="#fff"
                strokeWidth={1.5}
              />
            </g>
          )}
          {start && end && (
            <rect
              x={Math.min(start[0], end[0])}
              y={Math.min(start[1], end[1])}
              width={Math.abs(start[0] - end[0])}
              height={Math.abs(start[1] - end[1])}
              fill="#d5e56a22"
              stroke="#d5e56a"
            />
          )}
        </svg>
        {hover && focus && (
          <div
            className="tip"
            style={{
              left: Math.max(0, Math.min(w - 207, focus.x + 12)),
              top: Math.max(0, focus.y - 76),
            }}
          >
            #{hover.id + 1} · {classes[actual ? hover.truth : hover.pred]}
            <br />
            {count(hover.x[1])} µs · {count(hover.x[4] + hover.x[5])} B<br />
            {t("預測", "Pred.")} {pct(hover.p[hover.pred])}
          </div>
        )}
      </div>
      <div className="legend">
        {classes.map((c, i) => (
          <span key={c}>
            <i style={{ background: colors[i] }} />
            {c}{" "}
            <b>
              {count(
                list.filter((r) => (actual ? r.truth : r.pred) === i).length,
              )}
            </b>
          </span>
        ))}
      </div>
    </section>
  );
}

export function Tracks({ rows, current, select, t, actual }: Props) {
  const { ref, width } = useBox();
  const bins = Math.min(rows.length, Math.max(1, Math.floor(width / 5)));
  const tracks = classes.map(() => Array(bins).fill(0));
  rows.forEach(
    (r, i) =>
      tracks[actual ? r.truth : r.pred][Math.floor((i * bins) / rows.length)]++,
  );
  const peak = Math.max(1, ...tracks.flat());
  const [over, set] = useState<number>();
  const index = (e: React.PointerEvent) =>
    Math.min(
      rows.length - 1,
      Math.max(
        0,
        Math.floor(
          ((e.clientX - e.currentTarget.getBoundingClientRect().left) *
            rows.length) /
            width,
        ),
      ),
    );
  return (
    <section className="tracks">
      <div>
        {classes.map((c, i) => (
          <label key={i} style={{ color: colors[i] }}>
            {c}
          </label>
        ))}
        <small>{t("回放序號", "Flow index")}</small>
      </div>
      <div
        ref={ref}
        className="strip"
        onPointerMove={(e) => set(index(e))}
        onPointerLeave={() => set(undefined)}
        onPointerDown={(e) => select(rows[index(e)])}
      >
        <svg
          width={width}
          height="100%"
          viewBox={"0 0 " + width + " 100"}
          preserveAspectRatio="none"
        >
          {tracks.map((arr, i) => (
            <g key={i}>
              <line x1={0} x2={width} y1={i * 20 + 19} y2={i * 20 + 19} />
              {arr.map((n, j) =>
                n > 0 ? (
                  <rect
                    key={j}
                    x={(j * width) / bins}
                    y={i * 20 + 19 - (n * 18) / peak}
                    width={Math.max(1, width / bins - 1)}
                    height={(n * 18) / peak}
                    fill={colors[i]}
                  />
                ) : null,
              )}
            </g>
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <text
              key={i}
              x={(width * i) / 8}
              y={96}
              textAnchor={i === 0 ? "start" : i === 8 ? "end" : "middle"}
            >
              {Math.max(1, Math.round((rows.length * i) / 8))}
            </text>
          ))}
          <line
            x1={((current.seq - 0.5) / rows.length) * width}
            x2={((current.seq - 0.5) / rows.length) * width}
            y1={0}
            y2={80}
            style={{ stroke: "#e4ed93", strokeWidth: 2 }}
          />
        </svg>
        {over !== undefined && (
          <span
            className="tip"
            style={{
              top: -22,
              left: Math.min(width - 145, (over / rows.length) * width),
            }}
          >
            #{over + 1} · {classes[actual ? rows[over].truth : rows[over].pred]}
          </span>
        )}
      </div>
    </section>
  );
}
