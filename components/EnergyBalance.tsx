// Waterfall of the simplified thermal energy balance (thermal watts only).
// Values come straight from coolingDemand() inputs and outputs; nothing is invented.

export interface BalanceTerm { label: string; value: number }

export function EnergyBalance({ terms, total, totalLabel }: { terms: BalanceTerm[]; total: number; totalLabel: string }) {
  const rows: { label: string; start: number; end: number; kind: "gain" | "loss" | "total" }[] = [];
  let run = 0;
  for (const t of terms) {
    rows.push({ label: t.label, start: run, end: run + t.value, kind: t.value >= 0 ? "gain" : "loss" });
    run += t.value;
  }
  rows.push({ label: totalLabel, start: 0, end: total, kind: "total" });
  const lo = Math.min(0, ...rows.map((r) => Math.min(r.start, r.end)));
  const hi = Math.max(0, ...rows.map((r) => Math.max(r.start, r.end)));
  const span = hi - lo || 1;
  const W = 640, L = 190, R = 70, rowH = 34;
  const H = rows.length * rowH + 30;
  const x = (v: number) => L + ((v - lo) / span) * (W - L - R);
  const fmt = (v: number) => `${v >= 0 ? "" : "−"}${Math.abs(v).toFixed(1)} W`;
  return (
    <figure className="chart energy-balance">
      <figcaption className="chart-title">Energy balance (thermal W): how each term adds to the cooling demand</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Energy balance waterfall. ${rows.map((r) => `${r.label}: ${fmt(r.end - r.start)}`).join("; ")}.`}>
        <line x1={x(0)} x2={x(0)} y1={4} y2={H - 22} className="eb-zero" />
        {rows.map((r, i) => {
          const y = 8 + i * rowH;
          const a = Math.min(x(r.start), x(r.end)), b = Math.max(x(r.start), x(r.end));
          return (
            <g key={r.label}>
              <text x={L - 10} y={y + 15} textAnchor="end" className="eb-label">{r.label}</text>
              <rect x={a} y={y + 3} width={Math.max(2, b - a)} height={rowH - 14} rx={4} className={`eb-bar eb-${r.kind}`} />
              <text x={b + 6} y={y + 15} className="eb-value">{fmt(r.end - r.start)}</text>
              {i < rows.length - 1 && r.kind !== "total" && <line x1={x(r.end)} x2={x(r.end)} y1={y + rowH - 11} y2={y + rowH + 3} className="eb-link" />}
            </g>
          );
        })}
        <text x={x(0)} y={H - 6} textAnchor="middle" className="eb-axis">0 W</text>
      </svg>
      <div className="chart-legend">
        <span><span className="swatch eb-gain" /> Heat gain (adds to demand)</span>
        <span><span className="swatch eb-loss" /> Heat loss (reduces demand)</span>
        <span><span className="swatch eb-total" /> Cooling demand</span>
      </div>
    </figure>
  );
}
