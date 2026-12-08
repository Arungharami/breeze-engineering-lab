"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useWorkspace } from "./WorkspaceProvider";
import { NAV } from "./nav";
import { buildIndex, searchItems, type SearchItem } from "@/lib/search";

/** Ctrl/Cmd+K palette: jump to pages and search workspace records. */
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const { ws } = useWorkspace();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const base = useId();
  const returnFocus = useRef<Element | null>(null);

  const index = useMemo(() => buildIndex(ws), [ws]);
  const results: SearchItem[] = useMemo(() => {
    const pages = NAV.map((n) => ({ kind: "Page", title: n.label, detail: n.href, href: n.href }));
    if (!q.trim()) return pages;
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const pageHits = pages.filter((p) => terms.every((t) => p.title.toLowerCase().includes(t)));
    return [...pageHits, ...searchItems(index, q, 40)];
  }, [q, index]);

  useEffect(() => {
    returnFocus.current = document.activeElement;
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => {
      const el = returnFocus.current;
      setTimeout(() => el instanceof HTMLElement && el.isConnected && el.focus(), 0);
    };
  }, []);
  useEffect(() => setSel(0), [q]);

  const go = (item: SearchItem | undefined) => {
    if (!item) return;
    onClose();
    router.push(item.href);
  };

  return (
    <dialog ref={ref} className="dialog palette" aria-label="Search and jump" onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <input
        className="palette-input"
        type="search"
        role="combobox"
        aria-expanded="true"
        aria-controls={base + "-list"}
        aria-activedescendant={results[sel] ? `${base}-opt-${sel}` : undefined}
        aria-label="Search pages and records"
        placeholder="Search pages, requirements, risks, parts, diary…"
        value={q}
        autoFocus
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
          else if (e.key === "Enter") { e.preventDefault(); go(results[sel]); }
        }}
      />
      <ul id={base + "-list"} role="listbox" aria-label="Results">
        {results.length === 0 && <li className="muted" role="presentation">No matches.</li>}
        {results.map((r, i) => (
          <li key={`${r.kind}-${r.href}-${r.title}-${i}`} id={`${base}-opt-${i}`} role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)} onClick={() => go(r)}>
            <span className="kind">{r.kind}</span>
            <span>{r.title}</span>
            {r.kind !== "Page" && r.detail && <span className="detail">{r.detail}</span>}
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">{results.length} results</p>
    </dialog>
  );
}
