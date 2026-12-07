"use client";

import { useId, useMemo, useRef, useState } from "react";

export interface Series { name: string; points: { x: number; y: number | null }[]; /** Dashed stroke, e.g. a reference line that other series may overlap. */ dash?: boolean }

const SLOTS = ["var(--series-1)", "var(--series-2)", "var(--series-3)"];
const W = 640;
const H = 260;
const M = { top: 14, right: 96, bottom: 38, left: 56 };

function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return out;
}
const f = (n: number, dp = 2) => n.toLocaleString("en-US", { maximumFractionDigits: dp });

/**
 * Line chart: one y-axis, ≤ 3 series in fixed categorical order, legend plus
 * end-of-line direct labels, crosshair tooltip, and a table view.
 */
export function LineChart({
  title, series, xLabel, yLabel, xUnit = "", yUnit = "", markerX, markerLabel, note,
}: {
  title: string; series: Series[]; xLabel: string; yLabel: string; xUnit?: string; yUnit?: string; markerX?: number; markerLabel?: string; note?: string;
}) {
  const shown = series.slice(0, 3);
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const id = useId();

  const geo = useMemo(() => {
    const xs = shown.flatMap((s) => s.points.map((p) => p.x));
    const ys = shown.flatMap((s) => s.points.map((p) => p.y)).filter((y): y is number => y !== null);
    if (!xs.length || !ys.length) return null;
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    let y0 = Math.min(0, ...ys), y1 = Math.max(...ys);
    if (y1 === y0) y1 = y0 + 1;
    const yt = niceTicks(y0, y1);
    y0 = Math.min(y0, yt[0]);
    y1 = Math.max(y1, yt[yt.length - 1]);
    const sx = (x: number) => M.left + ((x - x0) / (x1 - x0 || 1)) * (W - M.left - M.right);
    const sy = (y: number) => H - M.bottom - ((y - y0) / (y1 - y0)) * (H - M.top - M.bottom);
    return { x0, x1, y0, y1, sx, sy, yt: niceTicks(y0, y1), xt: niceTicks(x0, x1, 6) };
  }, [shown]);

  if (!geo) return <div className="empty-state">{title}: not enough valid inputs to plot.</div>;
  const xsAll = shown[0].points.map((p) => p.x);

  const path = (pts: Series["points"]) => {
    let d = "";
    let pen = false;
    for (const p of pts) {
      if (p.y === null) { pen = false; continue; }
      d += `${pen ? "L" : "M"}${geo.sx(p.x).toFixed(1)},${geo.sy(p.y).toFixed(1)}`;
      pen = true;
    }
    return d;
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return;
    const x = ((e.clientX - r.left) / r.width) * W;
    let best = 0, bd = Infinity;
    xsAll.forEach((v, i) => { const d = Math.abs(geo.sx(v) - x); if (d < bd) { bd = d; best = i; } });
    setHover(best);
  };

  // Direct labels at line ends; nudge apart to avoid collisions.
  const ends = shown.map((s, i) => {
    const last = [...s.points].reverse().find((p) => p.y !== null);
    return { i, name: s.name, y: last ? geo.sy(last.y!) : null };
  }).filter((e) => e.y !== null) as { i: number; name: string; y: number }[];
  ends.sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 13) ends[k].y = ends[k - 1].y + 13;

  const hx = hover !== null ? xsAll[hover] : null;
  const tipLeftPct = hx !== null ? (geo.sx(hx) / W) * 100 : 0;

  return (
    <figure className="chart" style={{ margin: 0 }} aria-labelledby={id + "-t"}>
      <div className="card-head" style={{ marginBottom: "0.3rem" }}>
        <figcaption id={id + "-t"} style={{ fontWeight: 600, fontSize: "0.9rem" }}>{title}</figcaption>
        <button className="btn btn-small no-print" aria-pressed={table} onClick={() => setTable((v) => !v)}>{table ? "Show chart" : "Show table"}</button>
      </div>
      {table ? (
        <div className="table-wrap" tabIndex={0} role="region" aria-label={`${title} data`}>
          <table>
            <thead><tr><th scope="col">{xLabel}{xUnit ? ` (${xUnit})` : ""}</th>{shown.map((s) => <th scope="col" key={s.name} className="num">{s.name}{yUnit ? ` (${yUnit})` : ""}</th>)}</tr></thead>
            <tbody>
              {xsAll.map((x, i) => (
                <tr key={i}><td className="num">{f(x)}</td>{shown.map((s) => <td key={s.name} className="num">{s.points[i]?.y == null ? "—" : f(s.points[i].y!)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ position: "relative" }}>
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. ${yLabel} against ${xLabel}. Use Show table for values.`}
            onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
            <g className="axis">
              {geo.yt.map((t) => (
                <g key={"y" + t}>
                  <line className="gridline" x1={M.left} x2={W - M.right} y1={geo.sy(t)} y2={geo.sy(t)} />
                  <text x={M.left - 6} y={geo.sy(t) + 4} textAnchor="end">{f(t)}</text>
                </g>
              ))}
              {geo.xt.map((t) => <text key={"x" + t} x={geo.sx(t)} y={H - M.bottom + 16} textAnchor="middle">{f(t)}</text>)}
              <line className="baseline" x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} />
              <text x={(M.left + W - M.right) / 2} y={H - 4} textAnchor="middle">{xLabel}{xUnit ? ` (${xUnit})` : ""}</text>
              <text transform={`translate(12 ${(M.top + H - M.bottom) / 2}) rotate(-90)`} textAnchor="middle">{yLabel}{yUnit ? ` (${yUnit})` : ""}</text>
            </g>
            {markerX !== undefined && markerX >= geo.x0 && markerX <= geo.x1 && (
              <g>
                <line className="crosshair" x1={geo.sx(markerX)} x2={geo.sx(markerX)} y1={M.top} y2={H - M.bottom} />
                {markerLabel && <text className="label" x={geo.sx(markerX) + 4} y={M.top + 10}>{markerLabel}</text>}
              </g>
            )}
            {shown.map((s, i) => <path key={s.name} className="series" d={path(s.points)} stroke={SLOTS[i]} strokeDasharray={s.dash ? "7 5" : undefined} />)}
            {ends.map((e) => <text key={e.name} className="label" x={W - M.right + 6} y={e.y + 4}>{e.name}</text>)}
            {hx !== null && (
              <g>
                <line className="crosshair" x1={geo.sx(hx)} x2={geo.sx(hx)} y1={M.top} y2={H - M.bottom} />
                {shown.map((s, i) => {
                  const y = s.points[hover!]?.y;
                  return y == null ? null : <circle key={s.name} className="dot" cx={geo.sx(hx)} cy={geo.sy(y)} r={4.5} fill={SLOTS[i]} />;
                })}
              </g>
            )}
            <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} fill="transparent" />
          </svg>
          {hx !== null && (
            <div className="chart-tooltip" style={{ left: `${tipLeftPct}%`, top: 8, transform: tipLeftPct > 60 ? "translateX(-105%)" : "translateX(8px)" }}>
              <div><strong>{xLabel}: {f(hx)}{xUnit ? ` ${xUnit}` : ""}</strong></div>
              {shown.map((s, i) => (
                <div key={s.name}><span className="swatch" style={{ background: SLOTS[i] }} /> {s.name}: {s.points[hover!]?.y == null ? "—" : `${f(s.points[hover!].y!)}${yUnit ? ` ${yUnit}` : ""}`}</div>
              ))}
            </div>
          )}
        </div>
      )}
      {shown.length > 1 && (
        <div className="chart-legend" aria-hidden={table}>
          {shown.map((s, i) => <span key={s.name}><span className="swatch" style={s.dash ? { background: `repeating-linear-gradient(90deg, ${SLOTS[i]} 0 5px, transparent 5px 8px)` } : { background: SLOTS[i] }} />{s.name}{s.dash ? " (dashed)" : ""}</span>)}
        </div>
      )}
      {note && <p className="muted small" style={{ marginTop: "0.3rem" }}>{note}</p>}
    </figure>
  );
}
