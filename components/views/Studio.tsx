"use client";

import { useEffect, useRef, useState } from "react";
import { PageHeader, Section, Badge } from "../ui";

// Conceptual layout only: positions are illustrative and not dimensionally validated.
type Layer = "shell" | "coolant" | "wiring" | "components" | "sensors" | "heat";
const LAYERS: { id: Layer; label: string }[] = [
  { id: "shell", label: "Garment shell" },
  { id: "components", label: "Components" },
  { id: "coolant", label: "Coolant path" },
  { id: "wiring", label: "Wiring" },
  { id: "sensors", label: "Sensors" },
  { id: "heat", label: "Conceptual heat zones" },
];

interface Part { id: string; label: string; pos: [number, number, number]; size: [number, number, number]; color: number; side: "front" | "back" }
const PARTS: Part[] = [
  { id: "battery", label: "Battery pack", pos: [0, -0.45, -0.42], size: [0.36, 0.22, 0.08], color: 0x1f5fa8, side: "back" },
  { id: "controller", label: "Controller", pos: [0.22, 0.05, -0.42], size: [0.14, 0.1, 0.04], color: 0x3a424d, side: "back" },
  { id: "module", label: "Cooling module / heat sink", pos: [0, 0.3, -0.45], size: [0.3, 0.18, 0.1], color: 0xb8461b, side: "back" },
  { id: "pump", label: "Pump", pos: [-0.22, 0.02, -0.42], size: [0.1, 0.1, 0.06], color: 0x0b7a75, side: "back" },
  { id: "fan", label: "Fan", pos: [0, 0.3, -0.53], size: [0.16, 0.16, 0.03], color: 0x5c6573, side: "back" },
  { id: "panel", label: "User control panel", pos: [-0.28, 0.25, 0.38], size: [0.1, 0.07, 0.03], color: 0x132a4d, side: "front" },
];
const SENSORS: { label: string; pos: [number, number, number] }[] = [
  { label: "Skin temp (chest)", pos: [0.15, 0.2, 0.4] },
  { label: "Skin temp (back)", pos: [-0.12, -0.1, -0.4] },
  { label: "Battery temp", pos: [0.12, -0.45, -0.48] },
  { label: "Ambient / RH", pos: [0.36, 0.5, 0.3] },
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
  const labelsRef = useRef<HTMLDivElement>(null);
  const api = useRef<{ setView: (v: "front" | "back" | "side" | "iso") => void; setExploded: (e: boolean) => void; setLayers: (l: Record<Layer, boolean>) => void; setLabels: (on: boolean) => void } | null>(null);
  const [mode, setMode] = useState<"loading" | "3d" | "2d" | "error">("loading");
  const [error, setError] = useState("");
  const [exploded, setExploded] = useState(false);
  const [labels, setLabels] = useState(true);
  const [layers, setLayers] = useState<Record<Layer, boolean>>({ shell: true, coolant: true, wiring: true, components: true, sensors: true, heat: false });
  const [force2d, setForce2d] = useState(false);

  useEffect(() => {
    if (force2d) { setMode("2d"); return; }
    if (!webglAvailable()) { setMode("2d"); return; }
    let disposed = false;
    let cleanup = () => {};
    import("three").then((THREE) => {
      if (disposed || !canvasHost.current) return;
      try {
        const host = canvasHost.current;
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        host.appendChild(renderer.domElement);
        renderer.domElement.setAttribute("role", "img");
        renderer.domElement.setAttribute("aria-label", "Conceptual 3D layout of the cooling jacket. Use the view buttons to change angle; component list below.");
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 50);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
        const dir = new THREE.DirectionalLight(0xffffff, 1.4);
        dir.position.set(2, 3, 2);
        scene.add(dir);

        const groups: Record<Layer, InstanceType<typeof THREE.Group>> = {
          shell: new THREE.Group(), coolant: new THREE.Group(), wiring: new THREE.Group(), components: new THREE.Group(), sensors: new THREE.Group(), heat: new THREE.Group(),
        };
        Object.values(groups).forEach((g) => scene.add(g));

        // Torso shell: lathe profile, elliptical cross-section via scale.
        const profile = [[0.0, -0.7], [0.36, -0.68], [0.4, -0.4], [0.38, 0.0], [0.42, 0.35], [0.36, 0.55], [0.16, 0.66], [0.0, 0.68]].map(([r, y]) => new THREE.Vector2(r, y));
        const torsoGeo = new THREE.LatheGeometry(profile, 48);
        const shell = new THREE.Mesh(torsoGeo, new THREE.MeshStandardMaterial({ color: 0xc7d3e3, transparent: true, opacity: 0.38, roughness: 0.9, side: THREE.DoubleSide, depthWrite: false }));
        shell.scale.set(1, 1, 0.95);
        groups.shell.add(shell);
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(torsoGeo, 25), new THREE.LineBasicMaterial({ color: 0x5c6573, transparent: true, opacity: 0.35 }));
        edges.scale.copy(shell.scale);
        groups.shell.add(edges);

        // Conceptual heat zones (illustrative only): warmer colour on the upper back and chest.
        const heatGeo = torsoGeo.clone();
        const colors: number[] = [];
        const p = heatGeo.attributes.position;
        const c = new THREE.Color();
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          const t = Math.min(1, Math.max(0, (y + 0.5) / 1.1));
          c.setHSL(0.62 - 0.62 * t, 0.75, 0.5);
          colors.push(c.r, c.g, c.b);
        }
        heatGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
        const heat = new THREE.Mesh(heatGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
        heat.scale.set(1.01, 1.0, 0.96);
        groups.heat.add(heat);

        // Components
        const partMeshes: { mesh: InstanceType<typeof THREE.Mesh>; base: InstanceType<typeof THREE.Vector3>; label: string; dirOut: InstanceType<typeof THREE.Vector3> }[] = [];
        for (const part of PARTS) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(...part.size), new THREE.MeshStandardMaterial({ color: part.color, roughness: 0.6, metalness: 0.1 }));
          const base = new THREE.Vector3(...part.pos);
          m.position.copy(base);
          groups.components.add(m);
          partMeshes.push({ mesh: m, base, label: part.label, dirOut: new THREE.Vector3(base.x, 0, base.z).normalize() });
        }

        // Coolant loop: tubes over front and back panels.
        const loop = (pts: number[][]) => new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), true);
        const coolantMat = new THREE.MeshStandardMaterial({ color: 0x257de0, roughness: 0.4 });
        const back = loop([[-0.22, 0.02, -0.43], [-0.3, 0.4, -0.4], [0, 0.48, -0.41], [0.3, 0.4, -0.4], [0.3, -0.3, -0.42], [-0.3, -0.3, -0.42]]);
        const front = loop([[-0.3, 0.38, 0.38], [0, 0.46, 0.4], [0.3, 0.38, 0.38], [0.3, -0.3, 0.38], [0, -0.38, 0.4], [-0.3, -0.3, 0.38]]);
        groups.coolant.add(new THREE.Mesh(new THREE.TubeGeometry(back, 160, 0.012, 8, true), coolantMat));
        groups.coolant.add(new THREE.Mesh(new THREE.TubeGeometry(front, 160, 0.012, 8, true), coolantMat));
        const shoulder = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.3, 0.4, -0.4), new THREE.Vector3(-0.34, 0.6, 0), new THREE.Vector3(-0.3, 0.38, 0.38)]);
        groups.coolant.add(new THREE.Mesh(new THREE.TubeGeometry(shoulder, 40, 0.012, 8, false), coolantMat));

        // Wiring: battery → controller → pump / module / fan / panel / sensors.
        const wireMat = new THREE.LineBasicMaterial({ color: 0xf47230 });
        const wire = (a: number[], b: number[]) => {
          const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - 0.03];
          const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...(a as [number, number, number])), new THREE.Vector3(...(mid as [number, number, number])), new THREE.Vector3(...(b as [number, number, number])));
          groups.wiring.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)), wireMat));
        };
        const ctrl = PARTS[1].pos;
        wire(PARTS[0].pos, ctrl);
        [PARTS[2].pos, PARTS[3].pos, PARTS[4].pos].forEach((p2) => wire(ctrl, p2));
        wire(ctrl, [ -0.34, 0.6, 0 ]);
        wire([-0.34, 0.6, 0], PARTS[5].pos);
        SENSORS.forEach((s) => wire(ctrl, s.pos));

        // Sensors
        const sensorMeshes = SENSORS.map((s) => {
          const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), new THREE.MeshStandardMaterial({ color: 0x00b894 }));
          m.position.set(...s.pos);
          groups.sensors.add(m);
          return { mesh: m, label: s.label };
        });

        // Camera orbit
        let theta = 0.6, phi = 1.25, radius = 2.4;
        const target = new THREE.Vector3(0, 0, 0);
        const placeCamera = () => {
          camera.position.set(target.x + radius * Math.sin(phi) * Math.sin(theta), target.y + radius * Math.cos(phi), target.z + radius * Math.sin(phi) * Math.cos(theta));
          camera.lookAt(target);
        };
        placeCamera();
        let dragging = false, lx = 0, ly = 0;
        const el = renderer.domElement;
        const down = (e: PointerEvent) => { dragging = true; lx = e.clientX; ly = e.clientY; el.setPointerCapture(e.pointerId); };
        const move = (e: PointerEvent) => {
          if (!dragging) return;
          theta -= (e.clientX - lx) * 0.008;
          phi = Math.min(Math.PI - 0.15, Math.max(0.15, phi - (e.clientY - ly) * 0.008));
          lx = e.clientX; ly = e.clientY;
          placeCamera();
        };
        const up = () => { dragging = false; };
        const wheel = (e: WheelEvent) => { e.preventDefault(); radius = Math.min(6, Math.max(1.1, radius * (1 + Math.sign(e.deltaY) * 0.08))); placeCamera(); };
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
        el.addEventListener("wheel", wheel, { passive: false });

        let explode = 0, explodeTarget = 0, showLabels = true;
        const labelEls: HTMLDivElement[] = [];
        const labelTargets = [...partMeshes.map((p2) => ({ obj: p2.mesh, label: p2.label, layer: "components" as Layer })), ...sensorMeshes.map((s) => ({ obj: s.mesh, label: s.label, layer: "sensors" as Layer }))];
        const labelHost = labelsRef.current!;
        labelHost.innerHTML = "";
        for (const t of labelTargets) {
          const d = document.createElement("div");
          d.className = t.layer === "sensors" ? "studio-label studio-label-below" : "studio-label";
          d.textContent = t.label;
          d.setAttribute("aria-hidden", "true");
          labelHost.appendChild(d);
          labelEls.push(d);
        }

        const resize = () => {
          const w = host.clientWidth, h = host.clientHeight || 520;
          renderer.setSize(w, h, false);
          renderer.domElement.style.width = "100%";
          renderer.domElement.style.height = h + "px";
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        const ro = new ResizeObserver(resize);
        ro.observe(host);
        resize();

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let raf = 0;
        const v = new THREE.Vector3();
        const frame = () => {
          explode += reduced ? explodeTarget - explode : (explodeTarget - explode) * 0.12;
          for (const pm of partMeshes) pm.mesh.position.copy(pm.base).addScaledVector(pm.dirOut, explode * 0.35);
          renderer.render(scene, camera);
          const rect = renderer.domElement.getBoundingClientRect();
          labelTargets.forEach((t, i) => {
            const visible = showLabels && groups[t.layer].visible;
            t.obj.getWorldPosition(v);
            v.project(camera);
            const el2 = labelEls[i];
            if (!visible || v.z > 1) { el2.style.display = "none"; return; }
            el2.style.display = "block";
            el2.style.left = `${((v.x + 1) / 2) * rect.width}px`;
            el2.style.top = `${((1 - v.y) / 2) * rect.height}px`;
          });
          raf = requestAnimationFrame(frame);
        };
        frame();

        api.current = {
          setView: (view) => {
            ({ front: () => { theta = 0; phi = Math.PI / 2; }, back: () => { theta = Math.PI; phi = Math.PI / 2; }, side: () => { theta = Math.PI / 2; phi = Math.PI / 2; }, iso: () => { theta = 0.6; phi = 1.25; } })[view]();
            placeCamera();
          },
          setExploded: (e) => { explodeTarget = e ? 1 : 0; },
          setLayers: (l) => (Object.keys(groups) as Layer[]).forEach((k) => { groups[k].visible = l[k]; }),
          setLabels: (on) => { showLabels = on; },
        };
        setMode("3d");

        cleanup = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          el.removeEventListener("pointerdown", down);
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerup", up);
          el.removeEventListener("pointercancel", up);
          el.removeEventListener("wheel", wheel);
          scene.traverse((o) => {
            const m = o as unknown as { geometry?: { dispose(): void }; material?: { dispose(): void } | { dispose(): void }[] };
            m.geometry?.dispose();
            if (Array.isArray(m.material)) m.material.forEach((x) => x.dispose()); else m.material?.dispose();
          });
          renderer.dispose();
          el.remove();
          labelHost.innerHTML = "";
          api.current = null;
        };
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        setMode("2d");
      }
    }).catch((e) => { setError(String(e)); setMode("2d"); });
    return () => { disposed = true; cleanup(); };
  }, [force2d]);

  useEffect(() => { api.current?.setExploded(exploded); }, [exploded, mode]);
  useEffect(() => { api.current?.setLayers(layers); }, [layers, mode]);
  useEffect(() => { api.current?.setLabels(labels); }, [labels, mode]);

  const fullscreen = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  return (
    <>
      <PageHeader
        title="3D engineering studio"
        lead="Interactive conceptual layout of the jacket: component placement, coolant path, wiring and sensors. Drag to rotate, scroll to zoom."
      />
      <div className="banner banner-warn" role="note">
        <strong>Conceptual visualisation, not dimensionally validated.</strong> Positions, sizes and routing are illustrative placeholders, not the selected design or a manufacturing drawing.
      </div>
      <div ref={wrapRef} className="fs-target">
        <Section title="Model" aside={<div className="btn-row"><Badge tone="warn">Conceptual</Badge>{mode === "2d" && <Badge tone="info">2D fallback</Badge>}</div>}>
          <div className="btn-row no-print" style={{ marginBottom: "0.6rem" }} role="toolbar" aria-label="View controls">
            {(["front", "back", "side", "iso"] as const).map((v) => (
              <button key={v} className="btn btn-small" disabled={mode !== "3d"} onClick={() => api.current?.setView(v)}>{v === "iso" ? "Isometric" : v[0].toUpperCase() + v.slice(1)}</button>
            ))}
            <button className="btn btn-small" aria-pressed={exploded} disabled={mode !== "3d"} onClick={() => setExploded((e) => !e)}>Exploded view</button>
            <button className="btn btn-small" aria-pressed={labels} onClick={() => setLabels((l) => !l)}>Labels</button>
            <button className="btn btn-small" onClick={fullscreen}>Fullscreen</button>
            <button className="btn btn-small" aria-pressed={force2d} onClick={() => setForce2d((f) => !f)}>{force2d ? "Use 3D" : "Use 2D"}</button>
          </div>
          <fieldset className="btn-row no-print" style={{ border: 0, padding: 0, margin: "0 0 0.6rem" }}>
            <legend className="small muted" style={{ marginBottom: "0.3rem" }}>Layers</legend>
            {LAYERS.map((l) => (
              <label key={l.id} className="small" style={{ display: "inline-flex", gap: "0.3rem", alignItems: "center", marginRight: "0.6rem" }}>
                <input type="checkbox" checked={layers[l.id]} onChange={(e) => setLayers((s) => ({ ...s, [l.id]: e.target.checked }))} /> {l.label}
              </label>
            ))}
          </fieldset>
          {mode !== "2d" && (
            <div className="studio">
              <div ref={canvasHost} style={{ height: 520 }} />
              <div ref={labelsRef} className="studio-labels" style={{ display: labels ? "block" : "none" }} />
              {mode === "loading" && <p className="loading" role="status" style={{ position: "absolute", top: "45%", width: "100%", textAlign: "center" }}>Loading 3D view…</p>}
            </div>
          )}
          {mode === "2d" && <Fallback2D layers={layers} labels={labels} note={error ? `3D view unavailable (${error}).` : force2d ? "" : "WebGL is not available in this browser."} />}
          <div className="chart-legend" style={{ marginTop: "0.6rem" }}>
            <span><span className="swatch" style={{ background: "var(--series-1)" }} /> Coolant path</span>
            <span><span className="swatch" style={{ background: "var(--series-2)" }} /> Wiring</span>
            <span><span className="swatch" style={{ background: "var(--series-3)" }} /> Sensors</span>
          </div>
          {layers.heat && <><p className="small" style={{ marginTop: "0.5rem" }}>Conceptual heat zones: illustrative gradient only, not simulated or measured skin temperature.</p><div className="heat-legend" aria-hidden="true" /></>}
        </Section>
      </div>

      <Section title="Component placement (text alternative)">
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Component placement">
          <table>
            <caption className="sr-only">Components and sensors in the conceptual layout</caption>
            <thead><tr><th scope="col">Item</th><th scope="col">Side</th><th scope="col">Approximate location</th></tr></thead>
            <tbody>
              {PARTS.map((p) => <tr key={p.id}><td>{p.label}</td><td>{p.side}</td><td>{p.pos[1] > 0.2 ? "upper" : p.pos[1] < -0.2 ? "lower" : "mid"} {p.side === "back" ? "back" : "chest"}{p.pos[0] > 0.1 ? ", right" : p.pos[0] < -0.1 ? ", left" : ", centre"}</td></tr>)}
              {SENSORS.map((s) => <tr key={s.label}><td>{s.label} (sensor)</td><td>{s.pos[2] > 0 ? "front" : "back"}</td><td>{s.pos[1] > 0.2 ? "upper" : s.pos[1] < -0.2 ? "lower" : "mid"}</td></tr>)}
            </tbody>
          </table>
        </div>
        <p className="notes">Coolant runs in a loop over the back and chest panels via the left shoulder. Wiring runs from the battery to the controller, then to the pump, cooling module, fan, control panel and sensors.</p>
      </Section>
    </>
  );
}

function Fallback2D({ layers, labels, note }: { layers: Record<Layer, boolean>; labels: boolean; note: string }) {
  const panel = (side: "front" | "back", ox: number) => {
    const X = (x: number) => ox + 150 + x * 260 * (side === "back" ? -1 : 1);
    const Y = (y: number) => 200 - y * 260;
    return (
      <g key={side}>
        <text x={ox + 150} y={18} textAnchor="middle" className="label" style={{ fontWeight: 600 }}>{side === "front" ? "Front" : "Back"}</text>
        {layers.shell && <path d={`M${ox + 60},40 L${ox + 240},40 L${ox + 262},120 L${ox + 250},380 L${ox + 50},380 L${ox + 38},120 Z`} fill={layers.heat ? "url(#heat2d)" : "var(--card-2)"} stroke="var(--line-strong)" strokeWidth={1.5} />}
        {layers.coolant && <rect x={X(-0.3) < X(0.3) ? X(-0.3) : X(0.3)} y={Y(0.42)} width={Math.abs(X(0.3) - X(-0.3))} height={Y(-0.32) - Y(0.42)} rx={18} fill="none" stroke="var(--series-1)" strokeWidth={3} />}
        {layers.components && PARTS.filter((p) => p.side === side).map((p) => (
          <g key={p.id}>
            <rect x={X(p.pos[0]) - (p.size[0] * 260) / 2} y={Y(p.pos[1]) - (p.size[1] * 260) / 2} width={p.size[0] * 260} height={p.size[1] * 260} rx={3} fill="var(--navy-700)" opacity={0.85} />
            {labels && <text x={X(p.pos[0])} y={Y(p.pos[1]) + (p.size[1] * 260) / 2 + 12} textAnchor="middle" className="label">{p.label}</text>}
          </g>
        ))}
        {layers.sensors && SENSORS.filter((s) => (s.pos[2] > 0 ? "front" : "back") === side).map((s) => (
          <g key={s.label}>
            <circle cx={X(s.pos[0])} cy={Y(s.pos[1])} r={6} fill="var(--series-3)" />
            {labels && <text x={X(s.pos[0]) + 9} y={Y(s.pos[1]) + 4} className="label">{s.label}</text>}
          </g>
        ))}
        {layers.wiring && side === "back" && PARTS.filter((p) => p.side === "back" && p.id !== "controller").map((p) => (
          <line key={p.id} x1={X(PARTS[1].pos[0])} y1={Y(PARTS[1].pos[1])} x2={X(p.pos[0])} y2={Y(p.pos[1])} stroke="var(--series-2)" strokeWidth={1.5} strokeDasharray="4 3" />
        ))}
      </g>
    );
  };
  return (
    <div className="chart">
      {note && <p className="muted small">{note} Showing a 2D schematic instead.</p>}
      <svg viewBox="0 0 640 400" role="img" aria-label="2D schematic of the conceptual jacket layout, front and back. See the component placement table below.">
        <defs>
          <linearGradient id="heat2d" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#2c62c9" stopOpacity={0.35} /><stop offset="0.5" stopColor="#f2d16b" stopOpacity={0.35} /><stop offset="1" stopColor="#c92a2a" stopOpacity={0.35} />
          </linearGradient>
        </defs>
        {panel("front", 10)}
        {panel("back", 330)}
      </svg>
    </div>
  );
}
