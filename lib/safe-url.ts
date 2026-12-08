/** Returns the URL only if it uses http(s); otherwise undefined (blocks javascript:, data: etc.). */
export function safeHref(url: string): string | undefined {
  const u = url.trim();
  if (!u) return undefined;
  try {
    const p = new URL(u);
    return p.protocol === "http:" || p.protocol === "https:" ? p.href : undefined;
  } catch {
    return undefined;
  }
}
