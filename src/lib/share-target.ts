import type { ItemMode, Priority } from "@/lib/types";

export type QueueItem = {
  mode: ItemMode | string;
  sender_id: string;
  recipient_id: string | null;
  priority?: Priority | string;
};

/** When two people are paired, the share screen opens addressed to the partner. */
export function defaultRecipientId(
  viewerId: string,
  partnerId: string | null | undefined,
): string {
  return partnerId ? partnerId : viewerId;
}

export function isSaveForSelf(viewerId: string, recipientId: string): boolean {
  return recipientId === viewerId;
}

/**
 * A share is in the viewer's queue at every priority, including low.
 * Something saved for the sender is not incoming.
 */
export function isIncomingShare(item: QueueItem, viewerId: string): boolean {
  return (
    item.mode === "share" &&
    item.recipient_id === viewerId &&
    item.sender_id !== viewerId
  );
}

export function firstName(name: string): string {
  const word = name.trim().split(/\s+/)[0] ?? "";
  return word || "them";
}

/** Turn a failed response into a sentence the screen can show. */
export async function errorFromResponse(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { error?: unknown };
    if (typeof data?.error === "string" && data.error.trim()) return data.error.trim();
  } catch {
    // HTML or an empty body still needs a visible message.
  }
  return fallback;
}
