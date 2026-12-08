"use client";

import Link from "next/link";
import { useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge, SafeLink } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { componentTotals } from "@/lib/calc";
import { componentsCsv, fmt } from "@/lib/exports";
import { downloadText, stamp } from "@/lib/download";
import { newId, removeById, upsert } from "@/lib/ids";
import { PRICE_STATUS, PROCUREMENT, type ComponentItem } from "@/lib/types";

export const PRICE_LABEL: Record<ComponentItem["priceStatus"], string> = { missing: "Missing", estimated: "Estimate", listed: "Listed price", quoted: "Supplier quote" };
const PROC_LABEL: Record<ComponentItem["procurement"], string> = { "not-started": "Not started", shortlisted: "Shortlisted", ordered: "Ordered", received: "Received" };

export function PriceBadge({ s }: { s: ComponentItem["priceStatus"] }) {
  return <Badge tone={s === "quoted" ? "good" : s === "listed" ? "info" : s === "estimated" ? "warn" : "muted"}>{PRICE_LABEL[s]}</Badge>;
}

const fields: FieldDef<ComponentItem>[] = [
  { key: "subsystem", label: "Subsystem", column: true, required: true },
  { key: "part", label: "Part", column: true, required: true },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "mpn", label: "Manufacturer part number", column: true },
  { key: "quantity", label: "Quantity", type: "number", column: true, min: 0 },
  { key: "unitPrice", label: "Unit price", type: "number", column: true, min: 0, help: "Leave blank until you have a sourced price. Never invent a price." },
  { key: "currency", label: "Currency", column: true, help: "ISO code, e.g. USD, EUR, GBP. Totals are kept separate per currency." },
  { key: "priceStatus", label: "Price status", type: "select", column: true, options: PRICE_STATUS.map((s) => ({ value: s, label: PRICE_LABEL[s] })), render: (c) => <PriceBadge s={c.priceStatus} />, help: "Estimate = your own reasoned guess. Listed = public catalogue page. Quoted = written supplier quote." },
  { key: "shippingCost", label: "Shipping for this line", type: "number", min: 0, help: "Same currency as the line. Leave blank if unknown." },
  { key: "unitMassG", label: "Unit mass", unit: "g", type: "number", column: true, min: 0 },
  { key: "unitPowerW", label: "Unit power", unit: "W", type: "number", min: 0, help: "Nameplate or datasheet electrical power. Use the electrical lab for duty-weighted loads." },
  { key: "procurement", label: "Procurement", type: "select", column: true, options: PROCUREMENT.map((s) => ({ value: s, label: PROC_LABEL[s] })), render: (c) => PROC_LABEL[c.procurement] },
  { key: "supplierUrl", label: "Supplier URL", type: "url", column: true, render: (c) => c.supplierUrl ? <SafeLink href={c.supplierUrl}>Supplier<span className="sr-only"> for {c.part}</span></SafeLink> : <span className="muted">—</span> },
  { key: "datasheetUrl", label: "Datasheet URL", type: "url" },
  { key: "sourceDate", label: "Source date", type: "date", column: true, help: "Date the price and availability were checked." },
  { key: "alternatives", label: "Alternatives", type: "textarea", help: "Second-source parts and why they were not chosen." },
  { key: "assumptions", label: "Assumptions", type: "textarea" },
];

export function Components() {
  const { ws, update } = useWorkspace();
  const [proc, setProc] = useState<"all" | ComponentItem["procurement"]>("all");
  const t = componentTotals(ws.components);
  const lines = ws.components.length;
  const rows = ws.components.filter((c) => proc === "all" || c.procurement === proc);

  return (
    <>
      <PageHeader
        title="Bill of materials"
        lead="Priced list of what the jacket would be built with. Record the supplier, price status, date and assumptions for every line. Prices and specifications are never filled in automatically."
        actions={<>
          <Link className="btn" href="/library">Component library</Link>
          <button className="btn" onClick={() => downloadText(`breeze-bom-${stamp()}.csv`, componentsCsv(ws), "text/csv")}>Download CSV</button>
          <button className="btn" onClick={() => window.print()}>Print</button>
        </>}
      />
      <Section title="Totals" aside={<span className="muted small">Calculated from {lines} line{lines === 1 ? "" : "s"}</span>}>
        <div className="stats">
          <div className="stat">
            <div className="stat-label">Priced cost (parts)</div>
            {t.byCurrency.length === 0 ? <div className="stat-value">—</div> : t.byCurrency.map((c) => (
              <div key={c.currency} className="stat-value">{fmt(c.total)} <span className="small muted">{c.currency}</span></div>
            ))}
            {t.byCurrency.length > 1 && <Badge tone="warn">Mixed currencies, not converted</Badge>}
          </div>
          <div className="stat">
            <div className="stat-label">Shipping</div>
            {t.byCurrency.length === 0 ? <div className="stat-value">—</div> : t.byCurrency.map((c) => (
              <div key={c.currency} className="stat-value">{fmt(c.shipping)} <span className="small muted">{c.currency}</span></div>
            ))}
            <div className="muted small">Priced lines only</div>
          </div>
          <div className="stat">
            <div className="stat-label">Lines without a price</div>
            <div className="stat-value">{t.missingPrice}</div>
            {t.missingPrice > 0 && <div className="muted small">The cost total is incomplete.</div>}
          </div>
          <div className="stat">
            <div className="stat-label">Priced from estimates</div>
            <div className="stat-value">{t.estimatedPrice}</div>
            <div className="muted small">Replace with listed or quoted prices</div>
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
          Line total = quantity × unit price. Shipping is added per line in that line's currency. Lines missing a price, quantity or currency are left out of the cost total and counted above. Currencies are never converted automatically.
        </p>
      </Section>
      <Section title="Lines">
        <div className="filters no-print">
          <div className="field">
            <label htmlFor="f-proc">Procurement status</label>
            <select id="f-proc" value={proc} onChange={(e) => setProc(e.target.value as typeof proc)}>
              <option value="all">All</option>
              {PROCUREMENT.map((p) => <option key={p} value={p}>{PROC_LABEL[p]}</option>)}
            </select>
          </div>
          <span className="muted small" aria-live="polite">Showing {rows.length} of {lines}</span>
        </div>
        <RecordTable
          caption="Bill of materials"
          rows={rows}
          fields={fields}
          itemName="line"
          rowTitle={(c) => c.part}
          empty="No lines match this filter."
          createRow={(): ComponentItem => ({
            id: newId("bom"), libraryId: "", subsystem: "", part: "", manufacturer: "", mpn: "", quantity: 1, unitPrice: null, currency: "USD", priceStatus: "missing",
            shippingCost: null, unitMassG: null, unitPowerW: null, supplierUrl: "", datasheetUrl: "", sourceDate: "", procurement: "not-started", alternatives: "", assumptions: "",
          })}
          onSave={(c) => update((w) => ({ ...w, components: upsert(w.components, { ...c, currency: c.currency.trim().toUpperCase(), priceStatus: c.unitPrice === null ? "missing" : c.priceStatus === "missing" ? "estimated" : c.priceStatus }) }))}
          onDelete={(id) => update((w) => ({ ...w, components: removeById(w.components, id) }))}
        />
      </Section>
    </>
  );
}
