"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useWorkspace } from "./WorkspaceProvider";
import { downloadText, stamp } from "@/lib/download";

export const NAV = [
  { href: "/", label: "Overview" },
  { href: "/requirements", label: "Requirements" },
  { href: "/concepts", label: "Concepts" },
  { href: "/power", label: "Electrical budget" },
  { href: "/thermal", label: "Thermal feasibility" },
  { href: "/architecture", label: "Architecture" },
  { href: "/components", label: "Component list" },
  { href: "/diary", label: "Design diary" },
  { href: "/verification", label: "Verification" },
  { href: "/report", label: "Report" },
  { href: "/data", label: "Data & access" },
];

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { ready, saveState, loadStatus, dismissLoadStatus, corruptCopy } = useWorkspace();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar no-print">
        <button className="btn btn-ghost-dark" aria-expanded={open} aria-controls="sidebar" onClick={() => setOpen((v) => !v)}>
          {open ? "Close menu" : "Menu"}
        </button>
        <span className="brand-small">BREEZE Engineering Lab</span>
      </header>
      <aside id="sidebar" className={`sidebar no-print ${open ? "open" : ""}`}>
        <div className="brand">
          <svg aria-hidden="true" viewBox="0 0 32 32" width="28" height="28"><rect width="32" height="32" rx="7" fill="#132a4d" /><path d="M7 12c4-3 7 3 11 0s5-2 7-1M7 18c4-3 7 3 11 0s5-2 7-1M7 24c4-3 7 3 11 0" fill="none" stroke="#2dd4bf" strokeWidth="2.2" strokeLinecap="round" /></svg>
          <div>
            <div className="brand-name">BREEZE Engineering Lab</div>
            <div className="brand-sub">Arun's independent challenge project</div>
          </div>
        </div>
        <nav aria-label="Workspace sections">
          <ul>
            {NAV.map((n) => {
              const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
              return (
                <li key={n.href}>
                  <Link href={n.href} aria-current={active ? "page" : undefined} className={active ? "active" : ""} onClick={() => setOpen(false)}>
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="sidebar-foot" aria-live="polite">
          {!ready ? "Loading workspace…" : saveState.kind === "error" ? (
            <span className="save-error">Not saved: {saveState.error}</span>
          ) : saveState.kind === "saved" ? (
            <>Saved in this browser at {saveState.at}</>
          ) : (
            <>Stored in this browser on this device</>
          )}
          <div className="disclaimer">Independent work. Not affiliated with or endorsed by ThermaLabs.</div>
        </div>
      </aside>
      <main id="main" tabIndex={-1}>
        {ready && loadStatus.kind === "unavailable" && (
          <div className="banner banner-warn no-print" role="alert">
            <strong>Browser storage is unavailable.</strong> Edits last only until this tab closes. Export a backup from{" "}
            <Link href="/data">Data &amp; access</Link> to keep your work. ({loadStatus.detail})
          </div>
        )}
        {ready && loadStatus.kind === "corrupt" && (
          <div className="banner banner-warn no-print" role="alert">
            <strong>Saved data could not be read, so a fresh workspace was loaded.</strong>{" "}
            {loadStatus.preserved ? "The damaged copy is kept in this browser." : "The damaged copy could not be kept in storage."}{" "}
            <button
              className="btn btn-small"
              onClick={() => downloadText(`breeze-damaged-workspace-${stamp()}.json`, corruptCopy() ?? loadStatus.raw, "application/json")}
            >
              Download damaged copy
            </button>{" "}
            <button className="btn btn-small btn-quiet" onClick={dismissLoadStatus}>Dismiss</button>
            <details><summary>Details</summary><p className="mono small">{loadStatus.detail}</p></details>
          </div>
        )}
        {ready && saveState.kind === "error" && (
          <div className="banner banner-warn no-print" role="alert">
            <strong>Changes are not being saved:</strong> {saveState.error}. Export a backup now from <Link href="/data">Data &amp; access</Link>.
          </div>
        )}
        {ready ? children : <p className="loading">Loading workspace…</p>}
      </main>
    </div>
  );
}
