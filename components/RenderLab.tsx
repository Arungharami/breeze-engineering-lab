"use client";

// Off-screen render target for scripts/render-assets.ts. Renders one view of
// the conceptual model at a requested size, or exports the model as GLB.
// The page is not linked from the navigation; it is harmless if opened.

import { useEffect, useRef, useState } from "react";
import { RENDER_VIEWS, fovForFocal } from "@/lib/render-views";
import { ASSEMBLIES, MODEL } from "@/lib/product";

declare global {
  interface Window {
    __render?: { done: boolean; error?: string; info?: { three: string; gpu: string }; exportImages?: (widths: number[]) => Promise<{ master: string; webp: Record<number, string>; width: number; height: number }>; glb?: string };
  }
}

function b64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function RenderLab() {
  const host = useRef<HTMLDivElement>(null);
  const [msg, setMsg] = useState("Preparing…");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const exportGlb = q.get("export") === "glb";
    const view = RENDER_VIEWS.find((v) => v.id === q.get("view"));
    const W = Math.min(7680, Number(q.get("w") ?? 1920));
    const H = Math.min(4320, Number(q.get("h") ?? 1080));
    const alpha = q.get("alpha") === "1";
    window.__render = { done: false };
    let cancelled = false;

    Promise.all([import("three"), import("@/lib/jacket-model"), import("three/examples/jsm/exporters/GLTFExporter.js")]).then(async ([THREE, jm, { GLTFExporter }]) => {
      if (cancelled || !host.current) return;
      try {
        if (exportGlb) {
          const model = jm.buildJacket();
          model.root.userData = { ...model.root.userData, modelId: MODEL.id, revision: MODEL.revision, axes: MODEL.axes };
          const buf = await new Promise<ArrayBuffer>((res, rej) => new GLTFExporter().parse(model.root, (r) => res(r as ArrayBuffer), (e) => rej(e), { binary: true, onlyVisible: true }));
          window.__render = { done: true, glb: b64(buf), info: { three: THREE.REVISION, gpu: "" } };
          setMsg(`GLB exported: ${buf.byteLength} bytes`);
          return;
        }
        if (!view || !view.produced || !view.camera) throw new Error("Unknown or unproduced view");
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(1);
        renderer.setSize(W, H, false);
        host.current.appendChild(renderer.domElement);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "auto";
        const gl = renderer.getContext();
        const dbg = gl.getExtension("WEBGL_debug_renderer_info");
        const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));

        const scene = new THREE.Scene();
        jm.setupStudio(renderer, scene, { background: alpha ? "transparent" : view.background ?? "light", floor: true, shadowMapSize: 4096 });
        if (alpha) renderer.setClearColor(0x000000, 0);

        const models = view.lineup ? [-0.62, 0, 0.62] : [0];
        models.forEach((x, i) => {
          const m = jm.buildJacket();
          m.root.position.x = x;
          m.overlays.position.x = x;
          scene.add(m.root, m.overlays);
          if (view.lineup && i === 1) ASSEMBLIES.forEach((a) => m.setVisible(a.id, a.id.startsWith("GARMENT") || a.id === "MESH_VENTILATION" || a.id === "FASTENERS" || a.id === "LABELS"));
          if (view.lineup && i === 2) ASSEMBLIES.forEach((a) => m.setVisible(a.id, !(a.id.startsWith("GARMENT") || a.id === "MESH_VENTILATION" || a.id === "FASTENERS")));
          if (view.lineup && i === 0) m.root.rotation.y = 0.0;
          m.setExplode(view.explode ?? 0);
          if (view.section) m.setSection(view.section === "sagittal" ? new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0) : new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.01));
          (view.overlays ?? []).forEach((o) => m.setOverlay(o, true));
          if (view.overlays?.length) m.overlays.visible = true;
          if (view.isolate) m.setIsolated(view.isolate);
          (view.hidden ?? []).forEach((h) => m.setVisible(h, false));
          m.animate(0.9); // place flow markers
        });

        const c = view.camera;
        let camera: InstanceType<typeof THREE.PerspectiveCamera> | InstanceType<typeof THREE.OrthographicCamera>;
        if (c.kind === "perspective") {
          camera = new THREE.PerspectiveCamera(fovForFocal(c.focalMm), W / H, 0.02, 20);
        } else {
          const hh = c.height / 2, ww = hh * (W / H);
          camera = new THREE.OrthographicCamera(-ww, ww, hh, -hh, 0.05, 20);
        }
        camera.position.set(...c.position);
        camera.lookAt(new THREE.Vector3(...c.target));
        renderer.render(scene, camera);
        renderer.render(scene, camera);

        const composite = (): HTMLCanvasElement => {
          const out = document.createElement("canvas");
          out.width = W;
          out.height = H;
          const x = out.getContext("2d")!;
          x.drawImage(renderer.domElement, 0, 0);
          if (view.caption) {
            const pad = Math.round(H * 0.025), fs = Math.round(H * 0.022);
            x.font = `600 ${fs}px system-ui, 'Segoe UI', Arial, sans-serif`;
            const tw = x.measureText(view.caption).width;
            x.fillStyle = "rgba(11,18,32,0.82)";
            x.fillRect(pad, H - pad - fs * 2, tw + fs * 1.6, fs * 2);
            x.fillStyle = "#F8FAFC";
            x.textBaseline = "middle";
            x.fillText(view.caption, pad + fs * 0.8, H - pad - fs);
          }
          return out;
        };
        const scaleTo = (src: HTMLCanvasElement, w: number): HTMLCanvasElement => {
          let cur = src;
          while (cur.width / 2 >= w) {
            const half = document.createElement("canvas");
            half.width = Math.round(cur.width / 2);
            half.height = Math.round(cur.height / 2);
            const hx = half.getContext("2d")!;
            hx.imageSmoothingQuality = "high";
            hx.drawImage(cur, 0, 0, half.width, half.height);
            cur = half;
          }
          if (cur.width === w) return cur;
          const out = document.createElement("canvas");
          out.width = w;
          out.height = Math.round((cur.height * w) / cur.width);
          const ox = out.getContext("2d")!;
          ox.imageSmoothingQuality = "high";
          ox.drawImage(cur, 0, 0, out.width, out.height);
          return out;
        };

        window.__render = {
          done: true,
          info: { three: THREE.REVISION, gpu },
          exportImages: async (widths) => {
            const full = composite();
            const master = full.toDataURL("image/png").split(",")[1];
            const webp: Record<number, string> = {};
            for (const w of widths) webp[w] = scaleTo(full, w).toDataURL("image/webp", 0.88).split(",")[1];
            return { master, webp, width: W, height: H };
          },
        };
        setMsg(`Rendered ${view.id} at ${W}×${H}`);
      } catch (e) {
        window.__render = { done: true, error: e instanceof Error ? e.message : String(e) };
        setMsg("Render failed: " + (e instanceof Error ? e.message : String(e)));
      }
    });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="render-lab">
      <p role="status">{msg}</p>
      <div ref={host} />
    </div>
  );
}
