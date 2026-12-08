"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useWorkspace } from "./WorkspaceProvider";
import { CommandPalette } from "./CommandPalette";
import { NAV_GROUPS } from "./nav";
import { downloadText, stamp } from "@/lib/download";

type Theme = "light" | "dark";

function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);
  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("breeze-lab:theme", next);
    } catch {
      /* storage unavailable: theme lasts for this tab */
    }
    setTheme(next);
  };
  return [theme, toggle];
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const { ready, saveState, loadStatus, dismissLoadStatus, corruptCopy } = useWorkspace();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`app ${collapsed ? "collapsed" : ""}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <aside id="sidebar" className={`sidebar no-print ${open ? "open" : ""}`} aria-label="Sidebar">
        <div className="brand">
          <svg aria-hidden="true" viewBox="0 0 32 32" width="28" height="28"><rect width="32" height="32" rx="7" fill="#132a4d" /><path d="M7 12c4-3 7 3 11 0s5-2 7-1M7 18c4-3 7 3 11 0s5-2 7-1M7 24c4-3 7 3 11 0" fill="none" stroke="#8fc6f2" strokeWidth="2.2" strokeLinecap="round" /></svg>
          <div>
            <div className="brand-name">BREEZE Engineering Lab</div>
            <div className="brand-sub">Independent research platform</div>
          </div>
        </div>
        <nav aria-label="Workspace sections">
          {NAV_GROUPS.map((g) => (
            <div className="nav-group" key={g.title}>
              <div className="nav-group-title" id={`nav-${g.title.replace(/\W+/g, "-")}`}>{g.title}</div>
              <ul aria-labelledby={`nav-${g.title.replace(/\W+/g, "-")}`}>
                {g.items.map((n) => {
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
            </div>
          ))}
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
      <div className="content">
        <header className="toolbar no-print">
          <button className="btn mobile-only" aria-expanded={open} aria-controls="sidebar" onClick={() => setOpen((v) => !v)}>
            {open ? "Close menu" : "Menu"}
          </button>
          <button className="btn desktop-only" aria-pressed={collapsed} aria-controls="sidebar" onClick={() => setCollapsed((v) => !v)}>
            {collapsed ? "Show sidebar" : "Hide sidebar"}
          </button>
          <button className="btn search-trigger" onClick={() => setPaletteOpen(true)} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K">
            <span><span aria-hidden="true">⌕ </span><span className="search-label">Search records and pages</span><span className="sr-only">Search</span></span>
            <span className="kbd" aria-hidden="true">Ctrl K</span>
          </button>
          <span className="spacer" />
          <button className="btn" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
            {theme === "dark" ? "Light" : "Dark"}
          </button>
        </header>
        <main id="main" tabIndex={-1}>
          {ready && loadStatus.kind === "migrated" && (
            <div className="banner banner-info no-print" role="status">
              <strong>Your workspace was upgraded from {loadStatus.from} to the current format.</strong> Task statuses became stages and evidence
              labels were renamed. The original copy is still in this browser. <button className="btn btn-small btn-quiet" onClick={dismissLoadStatus}>Dismiss</button>
            </div>
          )}
          {ready && loadStatus.kind === "unavailable" && (
            <div className="banner banner-warn no-print" role="alert">
              <strong>Browser storage is unavailable.</strong> Edits last only until this tab closes. Export a backup from{" "}
              <Link href="/data">Data &amp; privacy</Link> to keep your work. ({loadStatus.detail})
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
              <strong>Changes are not being saved:</strong> {saveState.error}. Export a backup now from <Link href="/data">Data &amp; privacy</Link>.
            </div>
          )}
          {ready ? children : <p className="loading" role="status">Loading workspace…</p>}
        </main>
      </div>
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}
