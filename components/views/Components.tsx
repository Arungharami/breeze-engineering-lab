"use client";

import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { componentTotals } from "@/lib/calc";
import { componentsCsv, fmt } from "@/lib/exports";
import { downloadText, stamp } from "@/lib/download";
import { newId, removeById, upsert } from "@/lib/ids";
import type { ComponentItem } from "@/lib/types";

const fields: FieldDef<ComponentItem>[] = [
  { key: "subsystem", label: "Subsystem", column: true, required: true },
  { key: "part", label: "Part", column: true, required: true },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "mpn", label: "Manufacturer part number", column: true },
  { key: "quantity", label: "Quantity", type: "number", column: true, min: 0 },
  { key: "unitPrice", label: "Unit price", type: "number", column: true, min: 0, help: "Leave blank until you have a sourced price." },
  { key: "currency", label: "Currency", column: true, help: "ISO code, e.g. USD, EUR, GBP. Totals are kept separate per currency." },
  { key: "unitMassG", label: "Unit mass", unit: "g", type: "number", column: true, min: 0 },
  { key: "unitPowerW", label: "Unit power", unit: "W", type: "number", column: true, min: 0, help: "Nameplate or datasheet electrical power. Use the electrical budget for duty-weighted loads." },
  { key: "supplierUrl", label: "Supplier URL", type: "url", column: true, render: (c) => c.supplierUrl ? <a href={c.supplierUrl} target="_blank" rel="noopener noreferrer">Link<span className="sr-only"> to supplier for {c.part}</span></a> : <span className="muted">—</span> },
  { key: "sourceDate", label: "Source date", type: "date", column: true, help: "Date the price and availability were checked." },
  { key: "assumptions", label: "Assumptions", type: "textarea" },
];

export function Components() {
  const { ws, update } = useWorkspace();
  const t = componentTotals(ws.components);
  const lines = ws.components.length;

  return (
    <>
      <PageHeader
        title="Component list"
        lead="Priced list of what the jacket would be built with. Record the supplier, price date and assumptions for every line."
        actions={<button className="btn" onClick={() => downloadText(`breeze-components-${stamp()}.csv`, componentsCsv(ws), "text/csv")}>Download CSV</button>}
      />
      <Section title="Totals" aside={<span className="muted small">Calculated from {lines} line{lines === 1 ? "" : "s"}</span>}>
        <div className="stats">
          <div className="stat">
            <div className="stat-label">Priced cost</div>
            {t.byCurrency.length === 0 ? <div className="stat-value">—</div> : t.byCurrency.map((c) => (
              <div key={c.currency} className="stat-value">{fmt(c.total)} <span className="small muted">{c.currency}</span></div>
            ))}
            {t.byCurrency.length > 1 && <Badge tone="warn">Mixed currencies, not converted</Badge>}
          </div>
          <div className="stat">
            <div className="stat-label">Lines without a price</div>
            <div className="stat-value">{t.missingPrice}</div>
            {t.missingPrice > 0 && <div className="muted small">The cost total is incomplete.</div>}
          </div>
          <div className="stat">
            <div className="stat-label">Total mass</div>
            <div className="stat-value">{fmt(t.massG / 1000, 3)} <span className="small muted">kg</span></div>
            <div className="muted small">{fmt(t.massG)} g{t.massMissing ? `; ${t.massMissing} line(s) missing` : ""}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Nameplate power sum</div>
            <div className="stat-value">{fmt(t.powerW)} <span className="small muted">W</span></div>
            <div className="muted small">Not a runtime load{t.powerMissing ? `; ${t.powerMissing} line(s) missing` : ""}</div>
          </div>
        </div>
        <p className="notes" style={{ marginTop: "0.75rem" }}>
          Line total = quantity × unit price. Lines missing a price, quantity or currency are left out of the cost total and counted above. Currencies are never converted automatically. Mass and power totals are quantity × unit value.
        </p>
      </Section>
      <Section title="Lines">
        <RecordTable
          caption="Component list"
          rows={ws.components}
          fields={fields}
          itemName="component"
          rowTitle={(c) => c.part}
          createRow={() => ({ id: newId("bom"), subsystem: "", part: "", manufacturer: "", mpn: "", quantity: 1, unitPrice: null, currency: "USD", unitMassG: null, unitPowerW: null, supplierUrl: "", sourceDate: "", assumptions: "" })}
          onSave={(c) => update((w) => ({ ...w, components: upsert(w.components, { ...c, currency: c.currency.trim().toUpperCase() }) }))}
          onDelete={(id) => update((w) => ({ ...w, components: removeById(w.components, id) }))}
        />
      </Section>
    </>
  );
}
