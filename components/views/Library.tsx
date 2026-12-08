"use client";

import Link from "next/link";
import { useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge, SafeLink } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { PART_CATEGORY, type ComponentItem, type LibraryPart } from "@/lib/types";
import { newId, removeById, upsert } from "@/lib/ids";
import { libraryCsv } from "@/lib/exports";
import { downloadText, stamp } from "@/lib/download";

const fields: FieldDef<LibraryPart>[] = [
  { key: "category", label: "Category", type: "select", column: true, options: PART_CATEGORY.map((c) => ({ value: c, label: c })) },
  { key: "name", label: "Part", column: true, required: true },
  { key: "manufacturer", label: "Manufacturer", column: true },
  { key: "mpn", label: "Manufacturer part number", column: true },
  { key: "specs", label: "Key specifications", type: "textarea", help: "Copy from the datasheet, with units and test conditions. Never estimate a specification here." },
  { key: "datasheetUrl", label: "Datasheet URL", type: "url", column: true, render: (p) => p.datasheetUrl ? <SafeLink href={p.datasheetUrl}>Datasheet<span className="sr-only"> for {p.name}</span></SafeLink> : <Badge tone="warn">None</Badge> },
  { key: "supplierUrl", label: "Supplier URL", type: "url" },
  { key: "unitPrice", label: "Listed unit price", type: "number", column: true, min: 0, help: "From the supplier page on the verified date. Blank if not checked." },
  { key: "currency", label: "Currency" },
  { key: "massG", label: "Mass", unit: "g", type: "number", min: 0 },
  { key: "powerW", label: "Rated power", unit: "W", type: "number", min: 0 },
  { key: "availability", label: "Availability" },
  { key: "verifiedDate", label: "Verified on", type: "date", column: true, help: "When you last checked the price, availability and datasheet." },
  { key: "notes", label: "Notes", type: "textarea" },
];

export function Library() {
  const { ws, update } = useWorkspace();
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = ws.library
    .filter((p) => cat === "all" || p.category === cat)
    .filter((p) => !terms.length || terms.every((t) => `${p.name} ${p.manufacturer} ${p.mpn} ${p.specs}`.toLowerCase().includes(t)));

  const addToBom = (p: LibraryPart) => {
    const line: ComponentItem = {
      id: newId("bom"), libraryId: p.id, subsystem: p.category, part: p.name, manufacturer: p.manufacturer, mpn: p.mpn, quantity: 1,
      unitPrice: p.unitPrice, currency: p.currency || "USD", priceStatus: p.unitPrice == null ? "missing" : "listed", shippingCost: null,
      unitMassG: p.massG, unitPowerW: p.powerW, supplierUrl: p.supplierUrl, datasheetUrl: p.datasheetUrl, sourceDate: p.verifiedDate,
      procurement: "shortlisted", alternatives: "", assumptions: "Copied from the component library.",
    };
    update((w) => ({ ...w, components: [...w.components, line] }));
    setMsg(`Added "${p.name}" to the bill of materials.`);
  };

  return (
    <>
      <PageHeader
        title="Component library"
        lead="Searchable catalogue of candidate parts with datasheets, supplier links and the date each was verified. Add a part to the bill of materials when it is selected."
        actions={<>
          <Link className="btn" href="/components">Bill of materials</Link>
          <button className="btn" onClick={() => downloadText(`breeze-library-${stamp()}.csv`, libraryCsv(ws), "text/csv")}>Download CSV</button>
        </>}
      />
      <div className="banner banner-info" role="note">
        The library starts empty on purpose. Prices and specifications are never invented: enter them from a datasheet or supplier page and record the date you checked.
      </div>
      <Section title="Parts">
        <div className="filters" role="search">
          <div className="field" style={{ flex: "1 1 14rem" }}>
            <label htmlFor="l-q">Search</label>
            <input id="l-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, manufacturer, part number, spec" />
          </div>
          <div className="field">
            <label htmlFor="l-cat">Category</label>
            <select id="l-cat" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="all">All categories</option>
              {PART_CATEGORY.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <span className="muted small" aria-live="polite">Showing {rows.length} of {ws.library.length}</span>
        </div>
        <p className="sr-only" role="status">{msg}</p>
        {msg && <p className="small" aria-hidden="true"><Badge tone="good">Added</Badge> {msg}</p>}
        <RecordTable
          caption="Component library"
          rows={rows}
          fields={[...fields, { key: "id", label: "BOM", column: true, columnOnly: true, render: (p) => <button className="btn btn-small" aria-label={`Add ${p.name} to the bill of materials`} onClick={() => addToBom(p)}>Add to BOM</button> }]}
          itemName="part"
          rowTitle={(p) => p.name}
          empty={ws.library.length ? "No parts match." : "No parts yet. Add a part from its datasheet."}
          createRow={(): LibraryPart => ({ id: newId("lib"), category: cat === "all" ? PART_CATEGORY[0] : cat, name: "", manufacturer: "", mpn: "", specs: "", datasheetUrl: "", supplierUrl: "", unitPrice: null, currency: "USD", massG: null, powerW: null, availability: "", verifiedDate: "", notes: "" })}
          onSave={(p) => update((w) => ({ ...w, library: upsert(w.library, { ...p, currency: p.currency.trim().toUpperCase() }) }))}
          onDelete={(id) => update((w) => ({ ...w, library: removeById(w.library, id) }))}
        />
      </Section>
    </>
  );
}
