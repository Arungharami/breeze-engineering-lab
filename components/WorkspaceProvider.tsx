"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { CORRUPT_KEY, loadWorkspace, saveWorkspace, type KV, type LoadStatus } from "@/lib/storage";
import { createSeedWorkspace } from "@/lib/seed";
import type { Workspace } from "@/lib/types";

type SaveState = { kind: "idle" } | { kind: "saved"; at: string } | { kind: "error"; error: string };

interface Ctx {
  ws: Workspace;
  ready: boolean;
  loadStatus: LoadStatus;
  saveState: SaveState;
  update: (fn: (ws: Workspace) => Workspace) => void;
  replace: (ws: Workspace) => void;
  reset: () => void;
  dismissLoadStatus: () => void;
  corruptCopy: () => string | null;
}

const WorkspaceContext = createContext<Ctx | null>(null);

function getStore(): KV | null {
  try {
    const s = window.localStorage;
    const probe = "breeze-lab:probe";
    s.setItem(probe, "1");
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [ws, setWs] = useState<Workspace>(() => createSeedWorkspace("1970-01-01T00:00:00.000Z"));
  const [ready, setReady] = useState(false);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>({ kind: "new" });
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  const store = useRef<KV | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirty = useRef(false);
  const latest = useRef(ws);
  latest.current = ws;

  useEffect(() => {
    store.current = getStore();
    const { workspace, status } = loadWorkspace(store.current);
    setWs(workspace);
    setLoadStatus(status);
    setReady(true);
  }, []);

  const persist = useCallback((next: Workspace) => {
    const r = saveWorkspace(store.current, next);
    setSaveState(r.ok ? { kind: "saved", at: new Date().toLocaleTimeString() } : { kind: "error", error: r.error });
    dirty.current = false;
  }, []);

  // Debounced autosave, flushed on page hide.
  useEffect(() => {
    if (!ready || !dirty.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => persist(ws), 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [ws, ready, persist]);

  useEffect(() => {
    const flush = () => {
      if (dirty.current) persist(latest.current);
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [persist]);

  // Keep other tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== "breeze-lab:workspace:v1" || e.newValue === null) return;
      const { workspace, status } = loadWorkspace(store.current);
      if (status.kind === "loaded") setWs(workspace);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback((fn: (w: Workspace) => Workspace) => {
    dirty.current = true;
    setWs((prev) => {
      const next = fn(prev);
      return { ...next, meta: { ...next.meta, updatedAt: new Date().toISOString() } };
    });
  }, []);

  const replace = useCallback(
    (next: Workspace) => {
      setWs(next);
      persist(next);
    },
    [persist],
  );

  const reset = useCallback(() => {
    const fresh = createSeedWorkspace();
    setWs(fresh);
    persist(fresh);
  }, [persist]);

  const corruptCopy = useCallback(() => {
    try {
      return store.current?.getItem(CORRUPT_KEY) ?? null;
    } catch {
      return null;
    }
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{ ws, ready, loadStatus, saveState, update, replace, reset, corruptCopy, dismissLoadStatus: () => setLoadStatus({ kind: "loaded" }) }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): Ctx {
  const c = useContext(WorkspaceContext);
  if (!c) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return c;
}
