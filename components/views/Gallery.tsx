import Link from "next/link";
import { PageHeader, Section, Badge } from "../ui";
import { manifest, largest, srcSet, smallest } from "@/lib/gallery";
import type { ManifestEntry, RenderCategory } from "@/lib/render-views";

const CATEGORY: Record<RenderCategory, string> = {
  hero: "Hero views",
  orthographic: "Orthographic views",
  exploded: "Exploded and sectional views",
  details: "Details and conceptual visualisation",
  environments: "Use case and lineup",
};

function kb(bytes: number) {
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.round(bytes / 1024)} kB`;
}

function camera(e: ManifestEntry): string {
  const c = e.camera;
  if (!c) return "-";
  return c.kind === "perspective" ? `Perspective, ${c.focalMm} mm (full-frame equivalent)` : `Orthographic, ${c.height} m frame height`;
}

function Render({ e }: { e: ManifestEntry }) {
  if (!e.produced || !e.files?.length) {
    return (
      <figure className="gallery-item gallery-missing" id={e.id}>
        <div className="gallery-placeholder" role="img" aria-label={`${e.id} not produced`}><span>{e.id}</span><span>Not produced</span></div>
        <figcaption>
          <strong>{e.id}. {e.title}</strong>
          <p className="small">{e.reason}</p>
        </figcaption>
      </figure>
    );
  }
  const s = smallest(e), big = largest(e);
  return (
    <figure className={`gallery-item ${e.id.endsWith("-T") ? "checker" : ""}`} id={e.id}>
      <a href={big.path} className="gallery-link">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.path} srcSet={srcSet(e)} sizes="(max-width: 700px) 100vw, (max-width: 1200px) 50vw, 33vw" alt={e.alt} width={s.width} height={s.height} loading="lazy" decoding="async" />
        <span className="sr-only">Open {big.width} pixel version</span>
      </a>
      <figcaption>
        <div className="row-between"><strong>{e.id}. {e.title}</strong><Badge tone="warn">Conceptual</Badge></div>
        <details>
          <summary className="small">Render metadata</summary>
          <dl className="kv small">
            <dt>Engine</dt><dd>{e.engine}</dd>
            <dt>GPU / rasteriser</dt><dd>{e.renderer}</dd>
            <dt>Model</dt><dd>Revision {e.modelRevision}</dd>
            <dt>Camera</dt><dd>{camera(e)}</dd>
            <dt>Master</dt><dd>{e.master ? `${e.master.width} × ${e.master.height} PNG, ${kb(e.master.bytes)}, kept outside the repository` : "-"}</dd>
            <dt>Web files</dt><dd>{e.files.map((f) => `${f.width} px WebP (${kb(f.bytes)})`).join(", ")}</dd>
            <dt>Materials</dt><dd>{e.materials?.join(", ")}</dd>
            <dt>Rendered</dt><dd>{e.renderedAt?.slice(0, 10)}</dd>
            <dt>Status</dt><dd>Conceptual visualisation, not validated</dd>
          </dl>
        </details>
      </figcaption>
    </figure>
  );
}

export function Gallery() {
  const cats = Object.keys(CATEGORY) as RenderCategory[];
  const produced = manifest.entries.filter((e) => e.produced);
  return (
    <>
      <PageHeader
        title="Render gallery"
        lead="Render set R01–R14 of the conceptual model. Every image is produced from the same parametric geometry as the 3D studio and the drawings."
        actions={<Link className="btn" href="/studio">Open 3D studio</Link>}
      />
      <div className="banner banner-info" role="note">
        <strong>Render engine: {manifest.engine}</strong> V-Ray and Blender are not installed on the build machine, so no V-Ray or Cycles render was produced. These are real-time renders with physically based materials, not photographs and not images of a built or tested prototype.
      </div>
      <Section title="Summary">
        <dl className="kv">
          <dt>Views produced</dt><dd>{produced.length} images ({manifest.entries.filter((e) => !e.produced).length} view not produced; reason given below)</dd>
          <dt>Model revision</dt><dd>{manifest.modelRevision}</dd>
          <dt>Generated</dt><dd>{manifest.generatedAt.slice(0, 10)} with <code>npm run render:assets</code></dd>
          <dt>Rasteriser</dt><dd>{manifest.gpu}</dd>
          {manifest.glb && <><dt>3D model</dt><dd><a href={manifest.glb.path} download>Download GLB</a> ({kb(manifest.glb.bytes)}, SHA-256 <span className="mono small">{manifest.glb.sha256.slice(0, 16)}…</span>). Conceptual geometry in metres; not CAD and not for manufacture.</dd></>}
        </dl>
        <p className="notes">{manifest.note}</p>
      </Section>
      {cats.map((c) => {
        const items = manifest.entries.filter((e) => e.category === c);
        if (!items.length) return null;
        return (
          <Section key={c} title={CATEGORY[c]}>
            <div className="gallery-grid">{items.map((e) => <Render key={e.id} e={e} />)}</div>
          </Section>
        );
      })}
    </>
  );
}
