// Orthographic general-arrangement drawing generated from the same parametric
// model definition as the 3D studio (lib/product.ts). Conceptual only.

import {
  ANATOMY, HEM_Y, INTERFACE_ZONES, MODEL, NECK_Y, PLACEMENTS, SENSORS, SHELL_OFFSET, inGarment, necklineY, hemY, torsoPoint,
} from "@/lib/product";

export type DrawingView = "front" | "rear" | "left";

const S = 520; // px per metre in drawing space
const VIEW_LABEL: Record<DrawingView, string> = { front: "Front elevation", rear: "Rear elevation", left: "Left side elevation" };

function project(view: DrawingView, p: [number, number, number]): [number, number] {
  const [x, y, z] = p;
  // Front: viewer faces the wearer, so the wearer's left (+X) appears on the right of the sheet.
  if (view === "front") return [x, y];
  if (view === "rear") return [-x, y];
  return [-z, y]; // viewed from the wearer's left: front of the body on the left of the sheet
}

function facing(view: DrawingView, theta: number): boolean {
  const n = [Math.sin(theta), 0, Math.cos(theta)];
  if (view === "front") return n[2] > 0.15;
  if (view === "rear") return n[2] < -0.15;
  return n[0] > 0.15;
}

/** Silhouette of the kept shell: for each height, the extreme projected x. */
function silhouette(view: DrawingView): [number, number][] {
  const left: [number, number][] = [], right: [number, number][] = [];
  const steps = 90;
  for (let j = 0; j <= steps; j++) {
    const y = HEM_Y + ((NECK_Y - HEM_Y) * j) / steps;
    let min = Infinity, max = -Infinity;
    for (let i = 0; i < 360; i++) {
      const t = -Math.PI + (i / 360) * Math.PI * 2;
      if (!inGarment(t, y)) continue;
      const [px] = project(view, torsoPoint(t, y, SHELL_OFFSET));
      min = Math.min(min, px);
      max = Math.max(max, px);
    }
    if (Number.isFinite(min)) { left.push([min, y]); right.push([max, y]); }
  }
  return [...left, ...right.reverse()];
}

function paramPath(view: DrawingView, pts: [number, number][], off: number, toSvg: (p: [number, number]) => [number, number]): string {
  return pts
    .map(([t, y], i) => {
      const [sx, sy] = toSvg(project(view, torsoPoint(t, y, off)));
      return `${i ? "L" : "M"}${sx.toFixed(1)},${sy.toFixed(1)}`;
    })
    .join(" ");
}

export function TechnicalDrawing({ view, showHidden = true, compact = false }: { view: DrawingView; showHidden?: boolean; compact?: boolean }) {
  const W = 420, H = 470;
  const cx = W / 2, cy = 215;
  const toSvg = ([x, y]: [number, number]): [number, number] => [cx + x * S, cy - y * S];
  const sil = silhouette(view);
  const outline = sil.map((p, i) => { const [sx, sy] = toSvg(p); return `${i ? "L" : "M"}${sx.toFixed(1)},${sy.toFixed(1)}`; }).join(" ") + " Z";
  const xs = sil.map((p) => p[0]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const widthMm = Math.round((maxX - minX) * 1000);
  const heightMm = Math.round((NECK_Y - HEM_Y) * 1000);

  const modules = PLACEMENTS.filter((p) => p.assembly !== "PROTECTIVE_HOUSING" && facing(view, p.theta));
  const sensors = SENSORS.filter((s) => facing(view, s.theta));
  const zones = INTERFACE_ZONES.filter((z) => facing(view, (z.t0 + z.t1) / 2));
  const line = (t0: number, y0: number, t1: number, y1: number, n = 20) => Array.from({ length: n + 1 }, (_, k) => [t0 + ((t1 - t0) * k) / n, y0 + ((y1 - y0) * k) / n] as [number, number]);
  const seams: [number, number][][] = view === "front"
    ? [line(0.6, hemY(0.6), 0.76, 0.28), line(-0.6, hemY(-0.6), -0.76, 0.28)]
    : view === "rear" ? [line(Math.PI - 0.62, hemY(Math.PI), Math.PI - 0.8, 0.27), line(Math.PI + 0.62, hemY(Math.PI), Math.PI + 0.8, 0.27), line(Math.PI - 1.05, 0.255, Math.PI + 1.05, 0.255), line(Math.PI, hemY(Math.PI), Math.PI, necklineY(Math.PI))]
    : [];
  const meshPanel = view === "left" ? line(Math.PI / 2 - 0.3, -0.27, Math.PI / 2 + 0.3, -0.27, 6).concat(line(Math.PI / 2 + 0.3, -0.27, Math.PI / 2 + 0.3, 0.02, 6), line(Math.PI / 2 + 0.3, 0.02, Math.PI / 2 - 0.3, 0.02, 6), line(Math.PI / 2 - 0.3, 0.02, Math.PI / 2 - 0.3, -0.27, 6)) : null;

  const subsystemNo = (assembly: string) => ANATOMY.find((a) => a.assemblies.includes(assembly as never))?.n;
  const [hx0] = toSvg([minX, 0]), [hx1] = toSvg([maxX, 0]);
  const [, yTop] = toSvg([0, NECK_Y]), [, yBot] = toSvg([0, HEM_Y]);

  return (
    <svg className="tech-drawing" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${VIEW_LABEL[view]} of conceptual model ${MODEL.revision}. Illustrative, not to scale for manufacture.`}>
      <defs>
        <marker id={`arr-${view}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" className="td-dim-fill" /></marker>
      </defs>
      <rect x="0.5" y="0.5" width={W - 1} height={H - 1} className="td-frame" />
      <path d={outline} className="td-outline" />
      {meshPanel && <path d={paramPath(view, meshPanel, SHELL_OFFSET, toSvg)} className="td-mesh" />}
      {seams.map((s, i) => <path key={i} d={paramPath(view, s, SHELL_OFFSET, toSvg)} className="td-seam" />)}
      {view === "front" && <path d={paramPath(view, line(0, hemY(0), 0, necklineY(0)), SHELL_OFFSET, toSvg)} className="td-zip" />}
      {showHidden && zones.map((z) => (
        <path key={z.id} className="td-hidden" d={paramPath(view, [...line(z.t0, z.y0, z.t1, z.y0, 8), ...line(z.t1, z.y0, z.t1, z.y1, 4).slice(1), ...line(z.t1, z.y1, z.t0, z.y1, 8).slice(1), ...line(z.t0, z.y1, z.t0, z.y0, 4).slice(1)], 0, toSvg)} />
      ))}
      {modules.map((p) => {
        const [mx, my] = toSvg(project(view, torsoPoint(p.theta, p.y, SHELL_OFFSET + p.standOff)));
        const w = (view === "left" ? p.size[2] * 2.2 : p.size[0]) * S, h = p.size[1] * S;
        const n = subsystemNo(p.assembly);
        return (
          <g key={p.id}>
            <rect x={mx - w / 2} y={my - h / 2} width={w} height={h} rx={4} className="td-module" />
            {n && <g><circle cx={mx + w / 2 + 9} cy={my - h / 2 - 4} r={7} className="td-balloon" /><text x={mx + w / 2 + 9} y={my - h / 2 - 1} textAnchor="middle" className="td-balloon-t">{n}</text></g>}
          </g>
        );
      })}
      {sensors.map((s) => {
        const [sx, sy] = toSvg(project(view, torsoPoint(s.theta, s.y, SHELL_OFFSET)));
        return <circle key={s.id} cx={sx} cy={sy} r={4} className={s.inside ? "td-sensor-hidden" : "td-sensor"} />;
      })}
      {!compact && (
        <g className="td-dims">
          <line x1={hx0} y1={yBot + 18} x2={hx1} y2={yBot + 18} markerStart={`url(#arr-${view})`} markerEnd={`url(#arr-${view})`} />
          <text x={(hx0 + hx1) / 2} y={yBot + 32} textAnchor="middle">{widthMm} (model)</text>
          <line x1={hx1 + 20} y1={yTop} x2={hx1 + 20} y2={yBot} markerStart={`url(#arr-${view})`} markerEnd={`url(#arr-${view})`} />
          <text x={hx1 + 26} y={(yTop + yBot) / 2} transform={`rotate(90 ${hx1 + 26} ${(yTop + yBot) / 2})`} textAnchor="middle">{heightMm} (model)</text>
        </g>
      )}
      <g className="td-title">
        <line x1="0" y1={H - 52} x2={W} y2={H - 52} />
        <line x1={W * 0.58} y1={H - 52} x2={W * 0.58} y2={H} />
        <text x="10" y={H - 34} className="td-title-main">{VIEW_LABEL[view]}</text>
        <text x="10" y={H - 18}>BREEZE concept {MODEL.revision} · conceptual, not for manufacture</text>
        <text x={W * 0.58 + 8} y={H - 34}>Model mm, illustrative</text>
        <text x={W * 0.58 + 8} y={H - 18}>Dashed: hidden zones</text>
      </g>
    </svg>
  );
}
