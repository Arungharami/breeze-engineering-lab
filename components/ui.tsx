"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import type { Num } from "@/lib/types";
import { safeHref } from "@/lib/safe-url";

export function PageHeader({ title, lead, actions }: { title: string; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </div>
      {actions && <div className="page-actions no-print">{actions}</div>}
    </header>
  );
}

export function Section({ title, id, children, aside }: { title: string; id?: string; children: ReactNode; aside?: ReactNode }) {
  const auto = useId();
  const hid = (id ?? auto) + "-h";
  return (
    <section className="card" aria-labelledby={hid}>
      <div className="card-head">
        <h2 id={hid}>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "teal" | "warn" | "good" | "info" | "muted" | "danger" | "sim" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Field({ label, help, children, htmlFor, error }: { label: string; help?: ReactNode; children: ReactNode; htmlFor: string; error?: string }) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {help && <p className="help" id={htmlFor + "-help"}>{help}</p>}
      {error && <p className="field-error" id={htmlFor + "-err"}>{error}</p>}
    </div>
  );
}

/** Number input bound to number|null. Empty = null (left blank on purpose). */
export function NumberInput({
  id, value, onChange, min, max, step = "any", unit, describedBy, invalid,
}: {
  id: string; value: Num; onChange: (v: Num) => void; min?: number; max?: number; step?: string; unit?: string; describedBy?: string; invalid?: boolean;
}) {
  const [text, setText] = useState(value == null ? "" : String(value));
  useEffect(() => {
    const parsed = text.trim() === "" ? null : Number(text);
    if (parsed !== value && !(Number.isNaN(parsed) && value == null)) setText(value == null ? "" : String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <div className="input-unit">
      <input
        id={id}
        type="number"
        inputMode="decimal"
        step={step}
        min={min}
        max={max}
        value={text}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        onChange={(e) => {
          const v = e.target.value;
          setText(v);
          if (v.trim() === "") onChange(null);
          else {
            const n = Number(v);
            if (Number.isFinite(n)) onChange(n);
          }
        }}
      />
      {unit && <span className="unit" aria-hidden="true">{unit}</span>}
    </div>
  );
}

export function NumberField(props: {
  label: string; value: Num; onChange: (v: Num) => void; unit?: string; help?: ReactNode; min?: number; max?: number; invalid?: boolean;
}) {
  const id = useId();
  return (
    <Field label={props.unit ? `${props.label} (${props.unit})` : props.label} help={props.help} htmlFor={id}>
      <NumberInput id={id} value={props.value} onChange={props.onChange} unit={props.unit} min={props.min} max={props.max} describedBy={props.help ? id + "-help" : undefined} invalid={props.invalid} />
    </Field>
  );
}

export function TextField({ label, value, onChange, help, multiline, placeholder }: { label: string; value: string; onChange: (v: string) => void; help?: ReactNode; multiline?: boolean; placeholder?: string }) {
  const id = useId();
  return (
    <Field label={label} help={help} htmlFor={id}>
      {multiline ? (
        <textarea id={id} value={value} rows={4} placeholder={placeholder} aria-describedby={help ? id + "-help" : undefined} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} type="text" value={value} placeholder={placeholder} aria-describedby={help ? id + "-help" : undefined} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

export function SelectField<V extends string>({ label, value, onChange, options, help }: { label: string; value: V; onChange: (v: V) => void; options: readonly { value: V; label: string }[]; help?: ReactNode }) {
  const id = useId();
  return (
    <Field label={label} help={help} htmlFor={id}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as V)} aria-describedby={help ? id + "-help" : undefined}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </Field>
  );
}

export function ProgressBar({ label, percent, detail }: { label: string; percent: number; detail?: string }) {
  return (
    <div className="progress-row">
      <div className="progress-label">
        <span>{label}</span>
        <span className="num">{percent}%</span>
      </div>
      <div className="progress-track" role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${percent}%${detail ? ", " + detail : ""}`} title={detail}>
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
      {detail && <div className="progress-detail">{detail}</div>}
    </div>
  );
}

export function Errors({ errors }: { errors: string[] }) {
  if (!errors.length) return null;
  return (
    <div className="calc-errors" role="status">
      <strong>Cannot calculate yet:</strong>
      <ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul>
    </div>
  );
}

export function Result({ label, value, unit, kind = "estimate" }: { label: string; value: string; unit: string; kind?: "estimate" | "electrical" | "thermal" }) {
  return (
    <div className={`result result-${kind}`}>
      <div className="result-label">{label}</div>
      <div className="result-value"><span className="num">{value}</span> <span className="result-unit">{unit}</span></div>
    </div>
  );
}

/** Marks any figure produced by a model rather than a physical measurement. */
export function SimBadge({ children = "SIMULATED" }: { children?: ReactNode }) {
  return <span className="badge badge-sim">{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty-state">{children}</div>;
}

/** External link that only renders an anchor for http(s) URLs. */
export function SafeLink({ href, children }: { href: string; children?: ReactNode }) {
  const safe = safeHref(href);
  if (!safe) return href ? <span className="muted" title="Not an http(s) link">{href}</span> : <span className="muted">—</span>;
  return <a href={safe} target="_blank" rel="noopener noreferrer">{children ?? safe}</a>;
}
