"use client";

import { useRef, useState } from "react";
import { errorFromResponse, firstName } from "@/lib/share-target";

export function SendSavedButton({
  itemId,
  partnerName,
  compact = false,
}: {
  itemId: string;
  partnerName: string;
  compact?: boolean;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const who = compact ? firstName(partnerName) : partnerName;

  async function send() {
    if (busy.current || state === "sent") return;
    busy.current = true;
    setState("sending");
    setError(null);
    try {
      const response = await fetch(`/api/items/${itemId}/forward`, { method: "POST" });
      if (!response.ok) {
        setState("idle");
        setError(await errorFromResponse(response, "Could not send that. Try again."));
        return;
      }
      setState("sent");
    } catch {
      setState("idle");
      setError("Could not send that. Check your connection and try again.");
    } finally {
      busy.current = false;
    }
  }

  return (
    <div className={compact ? "w-24" : "min-w-0"}>
      <button
        type="button"
        disabled={state !== "idle"}
        onClick={() => void send()}
        aria-label={state === "sent" ? `Sent to ${partnerName}` : `Send to ${partnerName}`}
        className={
          compact
            ? "mt-1 w-full rounded-lg bg-ink px-1 py-1 text-[11px] font-semibold leading-tight text-foam disabled:opacity-60"
            : "mt-2 inline-flex h-11 max-w-full items-center rounded-xl bg-ink px-4 text-sm font-semibold text-foam disabled:opacity-60"
        }
      >
        <span className="block min-w-0 truncate">
          {state === "sent" ? `Sent to ${who}` : state === "sending" ? "Sending…" : `Send to ${who}`}
        </span>
      </button>
      {state === "sent" && !compact && (
        <p className="mt-2 text-sm font-semibold text-ink">
          {partnerName} will see it in their queue.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className={
            compact
              ? "mt-1 text-[11px] leading-tight text-destructive"
              : "mt-2 text-sm font-semibold text-destructive"
          }
        >
          {error}
        </p>
      )}
    </div>
  );
}
