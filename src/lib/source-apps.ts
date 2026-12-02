export type SourceAppMeta = {
  id: string;
  label: string;
  color: string;
  letter: string;
};

export const SOURCE_APPS: Record<string, SourceAppMeta> = {
  facebook: { id: "facebook", label: "Facebook", color: "#1877F2", letter: "f" },
  instagram: {
    id: "instagram",
    label: "Instagram",
    color: "#E1306C",
    letter: "IG",
  },
  youtube: { id: "youtube", label: "YouTube", color: "#FF0000", letter: "YT" },
  x: { id: "x", label: "X", color: "#111111", letter: "X" },
  pinterest: {
    id: "pinterest",
    label: "Pinterest",
    color: "#E60023",
    letter: "P",
  },
  tiktok: { id: "tiktok", label: "TikTok", color: "#010101", letter: "♪" },
  safari: { id: "safari", label: "Safari", color: "#0A84FF", letter: "S" },
  amazon: { id: "amazon", label: "Amazon", color: "#FF9900", letter: "a" },
  messages: { id: "messages", label: "Messages", color: "#34C759", letter: "💬" },
  link: { id: "link", label: "Link", color: "#0b1c24", letter: "↗" },
};

export function detectSourceApp(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (host.includes("facebook") || host.includes("fb.")) return "facebook";
    if (host.includes("instagram")) return "instagram";
    if (host.includes("youtube") || host.includes("youtu.be")) return "youtube";
    if (host === "x.com" || host.includes("twitter")) return "x";
    if (host.includes("pinterest") || host.includes("pin.it")) return "pinterest";
    if (host.includes("tiktok")) return "tiktok";
    if (host.includes("amazon")) return "amazon";
    return "link";
  } catch {
    return "link";
  }
}

export function getSourceApp(id: string): SourceAppMeta {
  return SOURCE_APPS[id] ?? SOURCE_APPS.link;
}
