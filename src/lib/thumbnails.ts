import { normalizeShareUrl } from "@/lib/embed";

export function guessThumbnail(raw: string): string {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    let id = "";
    if (host === "youtu.be") {
      id = url.pathname.split("/").filter(Boolean)[0] ?? "";
    } else if (host.endsWith("youtube.com")) {
      id =
        url.searchParams.get("v") ||
        (url.pathname.startsWith("/shorts/")
          ? url.pathname.split("/").filter(Boolean)[1]
          : "") ||
        "";
    }
    const clean = id.replace(/[^a-zA-Z0-9_-]/g, "");
    return clean ? `https://i.ytimg.com/vi/${clean}/hqdefault.jpg` : "";
  } catch {
    return "";
  }
}

export async function lookupThumbnail(raw: string): Promise<string> {
  const guessed = guessThumbnail(raw);
  if (guessed) return guessed;
  const page = normalizeShareUrl(raw);
  if (!page) return "";
  try {
    const response = await fetch(page, {
      redirect: "follow",
      signal: AbortSignal.timeout(2500),
      headers: {
        accept: "text/html",
        "user-agent": "ShareBetter/1.0",
      },
    });
    if (!response.ok) return "";
    const html = (await response.text()).slice(0, 250_000);
    const content = readOgImage(html);
    return content ? absolutize(content, response.url || page) : "";
  } catch {
    return "";
  }
}

function readOgImage(html: string): string {
  const patterns = [
    /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decode(match[1]);
  }
  return "";
}

function decode(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function absolutize(value: string, base: string): string {
  try {
    const url = new URL(value, base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.toString();
  } catch {
    return "";
  }
}
