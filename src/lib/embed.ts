/** Return an embeddable player URL, or null when ShareBetter should open the source instead. */
export function embedUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? youtubeEmbed(id) : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      if (url.pathname.startsWith("/watch")) {
        const id = url.searchParams.get("v");
        return id ? youtubeEmbed(id) : null;
      }
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") {
        return parts[1] ? youtubeEmbed(parts[1]) : null;
      }
      return null;
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = url.pathname.split("/").filter(Boolean).find((part) => /^\d+$/.test(part));
      return id ? `https://player.vimeo.com/video/${id}?autoplay=1` : null;
    }
    return null;
  } catch {
    return null;
  }
}

function youtubeEmbed(id: string) {
  const clean = id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!clean) return null;
  return `https://www.youtube.com/embed/${clean}?autoplay=1&playsinline=1&rel=0&enablejsapi=1`;
}

export function normalizeShareUrl(raw: string): string {
  const direct = parseShareUrl(raw);
  if (direct) return direct;
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const decoded = decodeURIComponent(trimmed);
    if (decoded === trimmed) return "";
    return parseShareUrl(decoded);
  } catch {
    return "";
  }
}

function parseShareUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const explicit = trimmed.match(/https?:\/\/[^\s<>"']+/i);
  const candidate = (explicit ? explicit[0] : trimmed).replace(/[)\]}>,.]+$/g, "");
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(candidate)
    ? candidate
    : `https://${candidate}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.toString();
  } catch {
    return "";
  }
}
