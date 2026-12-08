"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PageHeader, Section, Badge } from "../ui";
import { TechnicalDrawing, type DrawingView } from "../TechnicalDrawing";
import { ANATOMY, ASSEMBLIES, MATERIALS, MODEL, type AssemblyId, type SubsystemId } from "@/lib/product";
import type { JacketModel, Overlay, MaterialMode } from "@/lib/jacket-model";

type View = "front" | "rear" | "left" | "right" | "iso";
type SectionMode = "none" | "sagittal" | "coronal";

interface StudioApi {
  setView(v: View): void;
  reset(): void;
  model: JacketModel;
  setSection(m: SectionMode): void;
  setExploded(on: boolean): void;
  setAnimating(on: boolean): void;
  invalidate(): void;
  screenshot(): Promise<Blob | null>;
}

const OVERLAYS: { id: Overlay; label: string; color: string; note: string }[] = [
  { id: "heat", label: "Heat flow", color: "#F59E0B", note: "Conceptual heat path: body → interface zones (amber), cartridges → surroundings (red). Not simulated or measured." },
  { id: "electrical", label: "Electrical routing", color: "#A78BFA", note: "Harness from the battery to the controller, cartridges, user panel and sensors. Routing is illustrative." },
  { id: "flow", label: "Distribution path", color: "#38BDF8", note: "Possible fluid or air path from the zones to the cartridges. Depends on the selected cooling concept." },
];

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Studio() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const hotspotHost = useRef<HTMLDivElement>(null);
  const api = useRef<StudioApi | null>(null);
  const [mode, setMode] = useState<"loading" | "3d" | "2d">("loading");
  const [error, setError] = useState("");
  const [force2d, setForce2d] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [hotspots, setHotspots] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [materialMode, setMaterialMode] = useState<MaterialMode>("pbr");
  const [section, setSection] = useState<SectionMode>("none");
  const [overlays, setOverlays] = useState<Record<Overlay, boolean>>({ heat: false, electrical: false, flow: false });
  const [visible, setVisible] = useState<Record<AssemblyId, boolean>>(() => Object.fromEntries(ASSEMBLIES.map((a) => [a.id, true])) as Record<AssemblyId, boolean>);
  const [selected, setSelected] = useState<SubsystemId | null>(null);
  const [isolate, setIsolate] = useState(false);
  const [drawingView, setDrawingView] = useState<DrawingView>("front");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (force2d) { setMode("2d"); return; }
    if (!webglAvailable()) { setMode("2d"); return; }
    let disposed = false;
    let cleanup = () => {};
    Promise.all([import("three"), import("three/examples/jsm/controls/OrbitControls.js"), import("@/lib/jacket-model")])
      .then(([THREE, { OrbitControls }, jm]) => {
        if (disposed || !canvasHost.current) return;
        try {
          const host = canvasHost.current;
          const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
          renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
          host.appendChild(renderer.domElement);
          const el = renderer.domElement;
          el.setAttribute("role", "img");
          el.setAttribute("aria-label", `Interactive conceptual 3D model of the BREEZE jacket, revision ${MODEL.revision}. Drag to rotate, right-drag or Shift-drag to pan, scroll or pinch to zoom. Assembly list and subsystem details are available as text below.`);
          el.tabIndex = 0;
          const scene = new THREE.Scene();
          const dark = document.documentElement.dataset.theme === "dark";
          const teardownStudio = jm.setupStudio(renderer, scene, { background: dark ? "dark" : "light", floor: true, shadowMapSize: 1024 });
          const model = jm.buildJacket();
          scene.add(model.root, model.overlays);

          const camera = new THREE.PerspectiveCamera(30, 1, 0.02, 20);
          const controls = new OrbitControls(camera, el);
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          controls.enableDamping = !reduced;
          controls.minDistance = 0.35;
          controls.maxDistance = 4;
          controls.target.set(0, 0.01, 0);
          controls.keys = { LEFT: "ArrowLeft", UP: "ArrowUp", RIGHT: "ArrowRight", BOTTOM: "ArrowDown" };
          controls.listenToKeyEvents(el);
          const VIEWS: Record<View, [number, number, number]> = {
            front: [0, 0.02, 1.9], rear: [0, 0.02, -1.9], left: [1.9, 0.02, 0], right: [-1.9, 0.02, 0], iso: [1.05, 0.42, 1.5],
          };
          // Render on demand: a frame is drawn only when something changed. Continuous redraws
          // starve input handling on software (CPU) WebGL and waste battery on real devices.
          let dirty = true;
          let animating = false; // the flow overlay animates its particles
          const invalidate = () => { dirty = true; };
          controls.addEventListener("change", invalidate);
          const setView = (v: View) => {
            camera.position.set(...VIEWS[v]);
            controls.target.set(0, 0.01, 0);
            controls.update();
            invalidate();
          };
          setView("iso");

          const resize = () => {
            const w = host.clientWidth, h = host.clientHeight || 560;
            renderer.setSize(w, h, false);
            el.style.width = "100%";
            el.style.height = h + "px";
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            invalidate();
          };
          const ro = new ResizeObserver(resize);
          ro.observe(host);
          resize();

          // Hotspot markers (one per subsystem), positioned each frame.
          const hotspotEls = new Map<SubsystemId, HTMLElement>();
          hotspotHost.current?.querySelectorAll<HTMLElement>("[data-subsystem]").forEach((b) => hotspotEls.set(b.dataset.subsystem as SubsystemId, b));
          const anchorFor = (s: (typeof ANATOMY)[number]) => {
            const a = s.id === "rejection" ? "COOLING_MODULES" : s.id === "ui" ? "CONTROL_MODULE" : s.assemblies[0];
            const p = model.anchors[a].clone();
            if (s.id === "rejection") p.y += 0.07;
            if (s.id === "control") p.copy(model.anchors.POWER_MODULE).add(new THREE.Vector3(0.09, 0.03, 0));
            return { group: model.groups[a], p };
          };
          const anchors = ANATOMY.map((s) => ({ id: s.id, ...anchorFor(s) }));

          // Click to pick an assembly.
          const ray = new THREE.Raycaster();
          const ndc = new THREE.Vector2();
          let downAt = [0, 0];
          const onDown = (e: PointerEvent) => { downAt = [e.clientX, e.clientY]; };
          const onUp = (e: PointerEvent) => {
            if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) return;
            const r = el.getBoundingClientRect();
            ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
            ray.setFromCamera(ndc, camera);
            const hit = ray.intersectObject(model.root, true).find((h) => h.object.visible && (((h.object as unknown as { material: { opacity: number } }).material).opacity > 0.5));
            const asm = hit?.object.userData.assembly as AssemblyId | undefined;
            const sub = asm ? ASSEMBLIES.find((a) => a.id === asm)?.subsystem ?? null : null;
            setSelected(sub);
          };
          el.addEventListener("pointerdown", onDown);
          el.addEventListener("pointerup", onUp);

          let explode = 0;
          let explodeTarget = 0;
          const v = new THREE.Vector3();
          let raf = 0;
          let last = performance.now();
          const frame = (now: number) => {
            const dt = Math.min(0.1, (now - last) / 1000);
            last = now;
            const settling = Math.abs(explodeTarget - explode) > 1e-4;
            if (settling) {
              explode = reduced ? explodeTarget : explode + (explodeTarget - explode) * Math.min(1, dt * 6);
              if (Math.abs(explodeTarget - explode) <= 1e-4) explode = explodeTarget;
              model.setExplode(explode);
              dirty = true;
            }
            if (animating && !reduced) { model.animate(dt); dirty = true; }
            controls.update(); // applies damping; emits "change" while the camera moves
            if (!dirty) { raf = requestAnimationFrame(frame); return; }
            dirty = false;
            renderer.render(scene, camera);
            const rect = el.getBoundingClientRect();
            for (const a of anchors) {
              const b = hotspotEls.get(a.id);
              if (!b) continue;
              v.copy(a.p).add(a.group.position);
              // Facing test: outward direction of the anchor (horizontal) against the view direction.
              const facing = (v.x * (camera.position.x - v.x) + v.z * (camera.position.z - v.z)) > 0;
              v.project(camera);
              const show = v.z < 1 && a.group.visible;
              b.style.display = show ? "flex" : "none";
              b.classList.toggle("far", !facing);
              b.style.left = `${((v.x + 1) / 2) * rect.width}px`;
              b.style.top = `${((1 - v.y) / 2) * rect.height}px`;
            }
            raf = requestAnimationFrame(frame);
          };
          raf = requestAnimationFrame(frame);

          const planes = { sagittal: new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), coronal: new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.01) };
          api.current = {
            setView,
            reset: () => { setView("iso"); },
            model,
            setSection: (m) => model.setSection(m === "none" ? null : planes[m]),
            setExploded: (on) => { explodeTarget = on ? 1 : 0; invalidate(); },
            setAnimating: (on) => { animating = on; invalidate(); },
            invalidate,
            screenshot: () => new Promise((res) => { renderer.render(scene, camera); el.toBlob((b) => res(b), "image/png"); }),
          };
          setMode("3d");

          cleanup = () => {
            cancelAnimationFrame(raf);
            controls.removeEventListener("change", invalidate);
            ro.disconnect();
            el.removeEventListener("pointerdown", onDown);
            el.removeEventListener("pointerup", onUp);
            controls.dispose();
            model.dispose();
            teardownStudio();
            renderer.dispose();
            el.remove();
            api.current = null;
          };
        } catch (e) {
          setError(e instanceof Error ? e.message : String(e));
          setMode("2d");
        }
      })
      .catch((e) => { setError(String(e)); setMode("2d"); });
    return () => { disposed = true; cleanup(); };
  }, [force2d]);

  // Push UI state into the scene.
  useEffect(() => { api.current?.setExploded(exploded); }, [exploded, mode]);
  useEffect(() => { api.current?.model.setWireframe(wireframe); api.current?.invalidate(); }, [wireframe, mode]);
  useEffect(() => { api.current?.model.setMaterialMode(materialMode); api.current?.invalidate(); }, [materialMode, mode]);
  useEffect(() => { api.current?.setSection(section); api.current?.invalidate(); }, [section, mode]);
  useEffect(() => {
    (Object.keys(overlays) as Overlay[]).forEach((k) => api.current?.model.setOverlay(k, overlays[k]));
    api.current?.setAnimating(overlays.flow);
  }, [overlays, mode]);
  useEffect(() => { (Object.keys(visible) as AssemblyId[]).forEach((k) => api.current?.model.setVisible(k, visible[k])); api.current?.invalidate(); }, [visible, mode]);
  useEffect(() => {
    const sub = selected ? ANATOMY.find((a) => a.id === selected) : null;
    api.current?.model.setIsolated(isolate && sub ? sub.assemblies : null);
    api.current?.invalidate();
  }, [selected, isolate, mode]);

  const fullscreen = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };
  const screenshot = async () => {
    const blob = await api.current?.screenshot();
    if (!blob) { setStatus("Screenshot failed."); return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `breeze-concept-${MODEL.revision}-screenshot.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setStatus("Screenshot saved (conceptual model, real-time render).");
  };
  const downloadDrawing = () => {
    const svg = document.querySelector<SVGSVGElement>(".studio-drawing svg");
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = DRAWING_CSS;
    clone.prepend(style);
    const url = URL.createObjectURL(new Blob([clone.outerHTML], { type: "image/svg+xml" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `breeze-concept-${MODEL.revision}-${drawingView}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const sel = selected ? ANATOMY.find((a) => a.id === selected) : null;
  const is3d = mode === "3d";

  return (
    <>
      <PageHeader
        title="3D design studio"
        lead={<>Interactive conceptual model of the BREEZE Adaptive Cooling System, revision {MODEL.revision}. Drag to rotate, right-drag or Shift-drag to pan, scroll or pinch to zoom. Select a numbered hotspot or click a part for engineering notes.</>}
        actions={<><Link className="btn" href="/anatomy">Product anatomy</Link><Link className="btn" href="/gallery">Render gallery</Link></>}
      />
      <div className="banner banner-warn" role="note">
        <strong>Conceptual visualisation. Not CAD and not dimensionally validated.</strong> Geometry, module positions and routing are illustrative placeholders. The cooling mechanism is not selected, so the cartridges and distribution paths stand for whichever concept is chosen.
      </div>

      <div ref={wrapRef} className="fs-target">
        <Section title="Model" aside={<div className="btn-row"><Badge tone="warn">Conceptual</Badge>{mode === "2d" && <Badge tone="info">2D fallback</Badge>}</div>}>
          <div className="studio-toolbar no-print" role="toolbar" aria-label="Camera and display">
            <div className="btn-row">
              {(["front", "rear", "left", "right", "iso"] as const).map((v) => (
                <button key={v} className="btn btn-small" disabled={!is3d} onClick={() => api.current?.setView(v)}>{v === "iso" ? "Three-quarter" : v[0].toUpperCase() + v.slice(1)}</button>
              ))}
              <button className="btn btn-small" disabled={!is3d} onClick={() => api.current?.reset()}>Reset camera</button>
            </div>
            <div className="btn-row">
              <button className="btn btn-small" aria-pressed={exploded} disabled={!is3d} onClick={() => setExploded((e) => !e)}>Exploded view</button>
              <button className="btn btn-small" aria-pressed={wireframe} disabled={!is3d} onClick={() => setWireframe((w) => !w)}>Wireframe</button>
              <button className="btn btn-small" aria-pressed={materialMode === "class"} disabled={!is3d} onClick={() => setMaterialMode((m) => (m === "pbr" ? "class" : "pbr"))}>Material map</button>
              <button className="btn btn-small" aria-pressed={hotspots} onClick={() => setHotspots((h) => !h)}>Hotspots</button>
              <label className="small inline-select">Section
                <select value={section} disabled={!is3d} onChange={(e) => setSection(e.target.value as SectionMode)}>
                  <option value="none">None</option>
                  <option value="sagittal">Side cut (left half removed)</option>
                  <option value="coronal">Front cut (front half removed)</option>
                </select>
              </label>
              <button className="btn btn-small" disabled={!is3d} onClick={() => void screenshot()}>Screenshot</button>
              <button className="btn btn-small" onClick={fullscreen}>Fullscreen</button>
              <button className="btn btn-small" aria-pressed={force2d} onClick={() => setForce2d((f) => !f)}>{force2d ? "Use 3D" : "Use 2D"}</button>
            </div>
            <fieldset className="studio-fieldset">
              <legend className="small muted">Conceptual overlays</legend>
              {OVERLAYS.map((o) => (
                <label key={o.id} className="small check-inline">
                  <input type="checkbox" checked={overlays[o.id]} disabled={!is3d} onChange={(e) => setOverlays((s) => ({ ...s, [o.id]: e.target.checked }))} />
                  <span className="swatch" style={{ background: o.color }} aria-hidden="true" /> {o.label}
                </label>
              ))}
            </fieldset>
          </div>
          <div className="btn-row studio-subsystems no-print" role="group" aria-label="Subsystem notes (same as the numbered hotspots)">
            {ANATOMY.map((s) => (
              <button key={s.id} type="button" className="btn btn-small" aria-pressed={selected === s.id} onClick={() => setSelected((c) => (c === s.id ? null : s.id))}>{s.n}. {s.name}</button>
            ))}
          </div>
          <p className="sr-only" role="status" aria-live="polite">{status}</p>

          {mode !== "2d" && (
            <div className="studio studio-tall">
              <div ref={canvasHost} style={{ height: 560 }} />
              <div ref={hotspotHost} className="studio-hotspots" style={{ display: hotspots && is3d ? "block" : "none" }}>
                {ANATOMY.map((s) => (
                  <button key={s.id} type="button" data-subsystem={s.id} tabIndex={-1} aria-hidden="true" className={`hotspot ${selected === s.id ? "active" : ""}`} title={`${s.n}. ${s.name}`} onClick={() => setSelected((c) => (c === s.id ? null : s.id))}>
                    {s.n}
                  </button>
                ))}
              </div>
              {mode === "loading" && <p className="loading studio-loading" role="status">Loading 3D model…</p>}
              {sel && (
                <aside className="studio-annotation" aria-label={`Notes: ${sel.name}`}>
                  <div className="row-between"><strong>{sel.n}. {sel.name}</strong><button className="btn btn-small btn-quiet" onClick={() => setSelected(null)} aria-label="Close notes">Close</button></div>
                  <p className="small">{sel.purpose}</p>
                  <p className="small muted">{sel.assemblies.map((a) => ASSEMBLIES.find((x) => x.id === a)!.label).join(" · ")}</p>
                  <div className="btn-row">
                    <label className="small check-inline"><input type="checkbox" checked={isolate} onChange={(e) => setIsolate(e.target.checked)} /> Isolate</label>
                    <Link className="small" href={`/anatomy#${sel.id}`}>Full subsystem sheet</Link>
                  </div>
                  <Badge tone="warn">Proposed, not validated</Badge>
                </aside>
              )}
            </div>
          )}
          {mode === "2d" && (
            <div>
              <p className="muted small">{error ? `3D view unavailable (${error}). ` : force2d ? "" : "WebGL is not available in this browser. "}Showing orthographic drawings generated from the same model definition.</p>
              <div className="drawing-grid">
                <TechnicalDrawing view="front" compact />
                <TechnicalDrawing view="rear" compact />
                <TechnicalDrawing view="left" compact />
              </div>
            </div>
          )}
          {is3d && (
            <div className="chart-legend" style={{ marginTop: "0.6rem" }}>
              {OVERLAYS.filter((o) => overlays[o.id]).map((o) => <span key={o.id}><span className="swatch" style={{ background: o.color }} /> {o.note}</span>)}
              {materialMode === "class" && (Object.keys(MATERIALS) as (keyof typeof MATERIALS)[]).map((k) => <span key={k}><span className="swatch" style={{ background: MATERIALS[k].vis }} /> {MATERIALS[k].label}</span>)}
            </div>
          )}
        </Section>
      </div>

      <div className="grid-2">
        <Section title="Layers">
          <fieldset className="studio-fieldset layers">
            <legend className="sr-only">Assembly visibility</legend>
            {ASSEMBLIES.map((a) => (
              <label key={a.id} className="small check-inline">
                <input type="checkbox" checked={visible[a.id]} onChange={(e) => setVisible((s) => ({ ...s, [a.id]: e.target.checked }))} /> {a.label}
              </label>
            ))}
          </fieldset>
          <div className="btn-row" style={{ marginTop: "0.5rem" }}>
            <button className="btn btn-small" onClick={() => setVisible(Object.fromEntries(ASSEMBLIES.map((a) => [a.id, true])) as Record<AssemblyId, boolean>)}>Show all</button>
            <button className="btn btn-small" onClick={() => setVisible(Object.fromEntries(ASSEMBLIES.map((a) => [a.id, !a.id.startsWith("GARMENT") && a.id !== "MESH_VENTILATION"])) as Record<AssemblyId, boolean>)}>Engineering assemblies only</button>
          </div>
        </Section>
        <Section title="Model information">
          <dl className="kv">
            <dt>Model</dt><dd className="mono">{MODEL.id}, revision {MODEL.revision}</dd>
            <dt>Status</dt><dd>{MODEL.status}</dd>
            <dt>Configuration</dt><dd>{MODEL.configuration}</dd>
            <dt>Coordinates</dt><dd>{MODEL.axes}; units {MODEL.units}</dd>
            <dt>Source</dt><dd>Parametric code in <code>lib/product.ts</code> and <code>lib/jacket-model.ts</code>; GLB export in the <Link href="/gallery">gallery</Link></dd>
            <dt>Renderer</dt><dd>three.js real-time WebGL with physically based materials</dd>
          </dl>
        </Section>
      </div>

      <Section title="Orthographic drawings" aside={<button className="btn btn-small no-print" onClick={downloadDrawing}>Download SVG</button>}>
        <div className="btn-row no-print" role="group" aria-label="Drawing view" style={{ marginBottom: "0.5rem" }}>
          {(["front", "rear", "left"] as const).map((v) => <button key={v} className="btn btn-small" aria-pressed={drawingView === v} onClick={() => setDrawingView(v)}>{v === "left" ? "Left side" : v[0].toUpperCase() + v.slice(1)}</button>)}
        </div>
        <div className="studio-drawing"><TechnicalDrawing view={drawingView} /></div>
        <p className="notes">Generated from the parametric model. Numbers in balloons refer to the subsystems on the <Link href="/anatomy">anatomy page</Link>. Dimensions are model dimensions for an illustrative shape, not design values or garment sizes.</p>
      </Section>

      <Section title="Assemblies (text alternative)">
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Assemblies">
          <table>
            <caption className="sr-only">Assemblies in the conceptual model</caption>
            <thead><tr><th scope="col">Object</th><th scope="col">Assembly</th><th scope="col">Subsystem</th><th scope="col">Appearance material</th><th scope="col">Note</th></tr></thead>
            <tbody>
              {ASSEMBLIES.map((a) => {
                const s = ANATOMY.find((x) => x.id === a.subsystem)!;
                return <tr key={a.id}><td className="mono">{a.id}</td><td>{a.label}</td><td>{s.n}. {s.name}</td><td>{MATERIALS[a.material].label}</td><td>{a.note}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  );
}

const DRAWING_CSS = `
.td-frame{fill:#fff;stroke:#111827;stroke-width:1}
.td-outline{fill:#f1f5f9;stroke:#111827;stroke-width:1.6}
.td-seam{fill:none;stroke:#475569;stroke-width:0.8;stroke-dasharray:1 2}
.td-zip{fill:none;stroke:#111827;stroke-width:1.4}
.td-mesh{fill:none;stroke:#475569;stroke-width:1}
.td-hidden{fill:none;stroke:#0369a1;stroke-width:0.9;stroke-dasharray:5 3}
.td-module{fill:#e2e8f0;stroke:#111827;stroke-width:1.1}
.td-sensor{fill:#fff;stroke:#111827;stroke-width:1.1}
.td-sensor-hidden{fill:none;stroke:#0369a1;stroke-width:1;stroke-dasharray:2 2}
.td-balloon{fill:#fff;stroke:#111827}
.td-balloon-t,.td-dims text,.td-title text{font:10px system-ui,sans-serif;fill:#111827}
.td-title-main{font-weight:600}
.td-dims line,.td-title line{stroke:#111827;stroke-width:0.8}
.td-dim-fill{fill:#111827}`;
