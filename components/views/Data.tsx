"use client";

import { useRef, useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section } from "../ui";
import { parseWorkspaceText, serializeWorkspace } from "@/lib/storage";
import { downloadText, stamp } from "@/lib/download";
import { CONFIDENTIAL_FIELDS, redactForPublic } from "@/lib/privacy";
import type { Workspace } from "@/lib/types";

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

function summary(w: Workspace) {
  return [
    ["Project", w.meta.projectName],
    ["Owner", w.meta.owner],
    ["Last edited", new Date(w.meta.updatedAt).toLocaleString("en-GB")],
    ["Requirements", w.requirements.length],
    ["Concepts", w.concepts.length],
    ["Components", w.components.length],
    ["Diary entries", w.diary.length],
    ["Tasks", w.tasks.length],
  ] as const;
}

export function Data() {
  const { ws, replace, reset, loadStatus, saveState, corruptCopy } = useWorkspace();
  const [pending, setPending] = useState<{ name: string; data: Workspace } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const damaged = corruptCopy();

  const onFile = async (file: File | undefined) => {
    setErrors([]);
    setPending(null);
    setMessage("");
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setErrors([`The file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 5 MB.`]);
      return;
    }
    const r = parseWorkspaceText(await file.text());
    if (!r.ok) setErrors(r.errors.slice(0, 20).concat(r.errors.length > 20 ? [`…and ${r.errors.length - 20} more.`] : []));
    else setPending({ name: file.name, data: r.data });
  };

  return (
    <>
      <PageHeader title="Data and privacy" lead="Where your work is stored, how to back it up, what is confidential, and who can see what." />

      <Section title="Where your data is stored">
        <div className="notes">
          <p><strong>Your edits are saved only in this browser on this device</strong> (browser local storage). They are not sent to any server and do not sync to other browsers, devices or people.</p>
          <ul>
            <li>Clearing site data, private browsing, or a different browser or device all start from a blank workspace.</li>
            <li>Anyone with access to this browser profile can read the data.</li>
            <li>Export a JSON backup regularly, and before clearing your browser.</li>
          </ul>
          <p>
            Status:{" "}
            {loadStatus.kind === "unavailable" ? <strong>storage unavailable. Changes will be lost when this tab closes.</strong>
              : saveState.kind === "error" ? <strong>saving failed ({saveState.error}).</strong>
              : <>saving automatically{saveState.kind === "saved" ? `, last saved at ${saveState.at}` : ""}.</>}
          </p>
        </div>
      </Section>

      <div className="grid-2">
        <Section title="Back up">
          <p className="notes">Downloads the complete workspace as JSON. You can restore it here later.</p>
          <button className="btn btn-primary" onClick={() => downloadText(`breeze-workspace-${stamp()}.json`, serializeWorkspace(ws), "application/json")}>Download backup (JSON)</button>
          {damaged && (
            <p style={{ marginTop: "0.75rem" }}>
              <button className="btn" onClick={() => downloadText(`breeze-damaged-workspace-${stamp()}.json`, damaged, "application/json")}>Download damaged copy</button>{" "}
              <span className="muted small">A copy that could not be read earlier is kept for recovery.</span>
            </p>
          )}
        </Section>

        <Section title="Restore from backup">
          <div className="field">
            <label htmlFor="import-file">Choose a workspace JSON file</label>
            <input id="import-file" ref={fileRef} type="file" accept="application/json,.json" onChange={(e) => onFile(e.target.files?.[0])} />
            <p className="help">The file is checked against the workspace schema before anything changes.</p>
          </div>
          {errors.length > 0 && (
            <div className="calc-errors" role="alert">
              <strong>This file cannot be imported. Nothing was changed.</strong>
              <ul>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
            </div>
          )}
          {pending && (
            <div className="banner banner-teal" role="status" style={{ marginTop: "0.75rem" }}>
              <p><strong>{pending.name} is valid.</strong> Importing replaces the whole current workspace.</p>
              <table style={{ margin: "0.5rem 0" }}>
                <tbody>{summary(pending.data).map(([k, v]) => <tr key={k}><th scope="row" style={{ position: "static" }}>{k}</th><td>{String(v)}</td></tr>)}</tbody>
              </table>
              <div className="btn-row">
                <button className="btn" onClick={() => downloadText(`breeze-workspace-before-import-${stamp()}.json`, serializeWorkspace(ws), "application/json")}>Back up current first</button>
                <button className="btn btn-primary" onClick={() => {
                  replace(pending.data);
                  setPending(null);
                  if (fileRef.current) fileRef.current.value = "";
                  setMessage(`Imported ${pending.name}.`);
                }}>Replace workspace</button>
                <button className="btn" onClick={() => { setPending(null); if (fileRef.current) fileRef.current.value = ""; }}>Cancel</button>
              </div>
            </div>
          )}
          <p role="status" className="small">{message}</p>
        </Section>
      </div>

      <div style={{ height: "1.1rem" }} />

      <Section title="Public and confidential data">
        <div className="notes">
          <p>Some fields may hold confidential competition content once the brief arrives. A <strong>public-safe copy</strong> replaces them with a redaction marker so you can share a backup or attach it to a public issue.</p>
          <ul>{CONFIDENTIAL_FIELDS.map((f) => <li key={f}>{f}</li>)}</ul>
          <p>Redaction is a safety net, not a guarantee: review any export before sharing, because free-text fields elsewhere could still mention confidential details.</p>
        </div>
        <button className="btn" onClick={() => downloadText(`breeze-workspace-public-safe-${stamp()}.json`, serializeWorkspace(redactForPublic(ws)), "application/json")}>Download public-safe copy (JSON)</button>
      </Section>

      <Section title="Reset">
        <p className="notes">Replaces everything with the starting workspace. Download a backup first.</p>
        <button className="btn btn-danger" onClick={() => {
          if (window.confirm("Reset the workspace to its starting content? All edits in this browser will be lost.")) { reset(); setMessage("Workspace reset."); }
        }}>Reset workspace</button>
      </Section>

      <Section title="Access model">
        <div className="notes">
          <ul>
            <li><strong>Source code</strong> is in a <em>public</em> GitHub repository. Anyone can read it. Never commit the official brief, NDA or entry agreement, credentials, access keys or application records.</li>
            <li><strong>The deployed app</strong> serves only code and the public starting data. Your edits never leave this browser, so the URL alone does not expose them. No analytics, cookies or shared cloud storage are used.</li>
            <li><strong>Exported files</strong> (JSON, CSV, Markdown, PDF) are ordinary files. You control who receives them.</li>
            <li><strong>Before hosting confidential content</strong> (for example, a future server-side store holding brief targets), turn on authenticated Vercel Deployment Protection and use a private repository. Details are in the README.</li>
          </ul>
          <p>Note: the public rules say work made for the competition is handed over to ThermaLabs under the entry agreement. Check the agreement before publishing design work.</p>
        </div>
      </Section>
    </>
  );
}
