"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export type FieldType = "text" | "textarea" | "number" | "select" | "date" | "time" | "url" | "checkbox" | "strings";

export interface FieldDef<T> {
  key: keyof T & string;
  label: string;
  type?: FieldType;
  options?: readonly { value: string; label: string }[];
  /** Show as a table column. */
  column?: boolean;
  render?: (row: T) => ReactNode;
  help?: string;
  required?: boolean;
  unit?: string;
  min?: number;
  max?: number;
  /** Shown in the dialog but never written back. */
  readOnly?: boolean;
  /** Table column only; not shown in the edit dialog. */
  columnOnly?: boolean;
  /** Number fields: whole numbers only. */
  integer?: boolean;
}

type Draft = Record<string, string | boolean>;

function toDraft<T>(row: T, fields: FieldDef<T>[]): Draft {
  const d: Draft = {};
  for (const f of fields) {
    const v = row[f.key] as unknown;
    if (f.type === "checkbox") d[f.key] = Boolean(v);
    else if (f.type === "strings") d[f.key] = Array.isArray(v) ? v.join(", ") : "";
    else d[f.key] = v === null || v === undefined ? "" : String(v);
  }
  return d;
}

function fromDraft<T>(base: T, draft: Draft, fields: FieldDef<T>[]): { row: T; errors: Record<string, string> } {
  const out = { ...base } as Record<string, unknown>;
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const v = draft[f.key];
    if (f.readOnly || f.columnOnly) continue;
    if (f.type === "checkbox") {
      out[f.key] = Boolean(v);
      continue;
    }
    const s = String(v ?? "");
    if (f.type === "strings") {
      const list = s.split(",").map((x) => x.trim()).filter(Boolean);
      if (f.required && list.length === 0) errors[f.key] = "Required.";
      out[f.key] = [...new Set(list)];
      continue;
    }
    if (f.type === "number") {
      if (s.trim() === "") {
        if (f.required) errors[f.key] = "Required.";
        out[f.key] = null;
      } else {
        const n = Number(s);
        if (!Number.isFinite(n)) errors[f.key] = "Enter a finite number or leave blank.";
        else if (f.integer && !Number.isInteger(n)) errors[f.key] = "Enter a whole number.";
        else if (f.min !== undefined && n < f.min) errors[f.key] = `Must be at least ${f.min}.`;
        else if (f.max !== undefined && n > f.max) errors[f.key] = `Must be at most ${f.max}.`;
        out[f.key] = n;
      }
      continue;
    }
    if (f.required && !s.trim()) errors[f.key] = "Required.";
    if (f.type === "url" && s.trim() && !/^https?:\/\//i.test(s.trim())) errors[f.key] = "Use a full http(s):// address.";
    out[f.key] = f.type === "url" ? s.trim() : s;
  }
  return { row: out as T, errors };
}

export function RecordTable<T extends { id: string }>({
  caption,
  rows,
  fields,
  onSave,
  onDelete,
  createRow,
  itemName,
  rowTitle,
  empty = "No records yet.",
  rowClass,
}: {
  caption: string;
  rows: T[];
  fields: FieldDef<NoInfer<T>>[];
  onSave: (row: NoInfer<T>) => void;
  onDelete: (id: string) => void;
  createRow: () => NoInfer<T>;
  itemName: string;
  rowTitle: (row: T) => string;
  empty?: string;
  rowClass?: (row: T) => string | undefined;
}) {
  const [editing, setEditing] = useState<{ row: T; isNew: boolean } | null>(null);
  const columns = fields.filter((f) => f.column);
  const returnFocus = useRef<HTMLElement | null>(null);

  // Focus can only move back once the modal dialog has left the DOM.
  const restoreFocus = () => setTimeout(() => returnFocus.current?.isConnected && returnFocus.current.focus(), 0);

  const open = (row: T, isNew: boolean, trigger: HTMLElement) => {
    returnFocus.current = trigger;
    setEditing({ row, isNew });
  };

  return (
    <>
      <div className="table-tools no-print">
        <button className="btn btn-primary" onClick={(e) => open(createRow(), true, e.currentTarget)}>
          Add {itemName}
        </button>
        <span className="muted small">{rows.length} {rows.length === 1 ? itemName : itemName + "s"}</span>
      </div>
      <div className="table-wrap" tabIndex={0} role="region" aria-label={caption}>
        <table>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col">{c.label}{c.unit ? ` (${c.unit})` : ""}</th>
              ))}
              <th scope="col" className="no-print"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={columns.length + 1} className="empty">{empty}</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className={rowClass?.(r)}>
                {columns.map((c) => (
                  <td key={c.key} className={c.type === "number" ? "num" : c.type === "date" || c.type === "time" ? "nowrap" : undefined}>
                    {c.render ? c.render(r) : display(r[c.key])}
                  </td>
                ))}
                <td className="actions no-print">
                  <button className="btn btn-small" onClick={(e) => open(r, false, e.currentTarget)} aria-label={`Edit ${rowTitle(r)}`}>
                    Edit
                  </button>
                  <button
                    className="btn btn-small btn-danger"
                    aria-label={`Delete ${rowTitle(r)}`}
                    onClick={() => {
                      if (window.confirm(`Delete ${itemName} "${rowTitle(r)}"? This cannot be undone.`)) onDelete(r.id);
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && (
        <EditDialog
          title={`${editing.isNew ? "Add" : "Edit"} ${itemName}`}
          row={editing.row}
          fields={fields}
          onCancel={() => {
            setEditing(null);
            restoreFocus();
          }}
          onSubmit={(row) => {
            onSave(row);
            setEditing(null);
            restoreFocus();
          }}
        />
      )}
    </>
  );
}

function display(v: unknown): ReactNode {
  if (v === null || v === undefined || v === "") return <span className="muted">—</span>;
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) return v.length ? v.join(", ") : <span className="muted">—</span>;
  if (typeof v === "number") return v.toLocaleString("en-US", { maximumFractionDigits: 4 });
  const s = String(v);
  return s.length > 140 ? s.slice(0, 137) + "…" : s;
}

function EditDialog<T>({ title, row, fields, onCancel, onSubmit }: { title: string; row: T; fields: FieldDef<T>[]; onCancel: () => void; onSubmit: (row: T) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  fields = fields.filter((f) => !f.columnOnly);
  const [draft, setDraft] = useState<Draft>(() => toDraft(row, fields));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const base = useId();

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog ref={ref} className="dialog" aria-labelledby={base + "-title"} onCancel={(e) => { e.preventDefault(); onCancel(); }}>
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          const r = fromDraft(row, draft, fields);
          setErrors(r.errors);
          if (Object.keys(r.errors).length) {
            const first = fields.find((f) => r.errors[f.key]);
            if (first) document.getElementById(`${base}-${first.key}`)?.focus();
            return;
          }
          onSubmit(r.row);
        }}
        noValidate
      >
        <h2 id={base + "-title"}>{title}</h2>
        <div className="dialog-body form-grid">
          {fields.map((f) => {
            const id = `${base}-${f.key}`;
            const err = errors[f.key];
            const describedBy = [f.help ? id + "-help" : "", err ? id + "-err" : ""].filter(Boolean).join(" ") || undefined;
            const common = { id, "aria-describedby": describedBy, "aria-invalid": err ? true : undefined, required: f.required, readOnly: f.readOnly };
            const val = draft[f.key];
            const set = (v: string | boolean) => setDraft((d) => ({ ...d, [f.key]: v }));
            const wide = f.type === "textarea";
            return (
              <div key={f.key} className={`field ${wide ? "field-wide" : ""} ${f.type === "checkbox" ? "field-check" : ""}`}>
                {f.type === "checkbox" ? (
                  <label htmlFor={id}>
                    <input type="checkbox" {...common} checked={Boolean(val)} onChange={(e) => set(e.target.checked)} /> {f.label}
                  </label>
                ) : (
                  <label htmlFor={id}>
                    {f.label}
                    {f.unit ? ` (${f.unit})` : ""}
                    {f.required ? <span aria-hidden="true"> *</span> : null}
                  </label>
                )}
                {f.type === "textarea" ? (
                  <textarea {...common} rows={3} value={String(val)} onChange={(e) => set(e.target.value)} />
                ) : f.type === "select" ? (
                  <select {...common} value={String(val)} onChange={(e) => set(e.target.value)}>
                    {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : f.type === "checkbox" ? null : (
                  <input
                    {...common}
                    type={f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "time" ? "time" : f.type === "url" ? "url" : "text"}
                    step={f.type === "number" ? (f.integer ? "1" : "any") : undefined}
                    inputMode={f.type === "number" ? "decimal" : undefined}
                    value={String(val)}
                    onChange={(e) => set(e.target.value)}
                  />
                )}
                {f.help && <p className="help" id={id + "-help"}>{f.help}</p>}
                {err && <p className="field-error" id={id + "-err"}>{err}</p>}
              </div>
            );
          })}
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save</button>
        </div>
      </form>
    </dialog>
  );
}
