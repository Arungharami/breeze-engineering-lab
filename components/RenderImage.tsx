import { renderEntry, smallest, srcSet } from "@/lib/gallery";

/** Responsive, lazy-loaded render from the manifest. Renders nothing if the view was not produced. */
export function RenderImage({ id, sizes = "(max-width: 900px) 100vw, 50vw", priority = false, className }: { id: string; sizes?: string; priority?: boolean; className?: string }) {
  const e = renderEntry(id);
  if (!e || !e.files?.length) return null;
  const s = smallest(e);
  const ratio = s.height / s.width;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className ?? "render-img"}
      src={s.path}
      srcSet={srcSet(e)}
      sizes={sizes}
      alt={e.alt}
      width={s.width}
      height={Math.round(s.width * ratio)}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}
