"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RichNotice } from "@/components/rich-notice";
import { SendSavedButton } from "@/components/share/send-saved-button";
import { embedUrl } from "@/lib/embed";
import { PRIORITY_META } from "@/lib/priorities";
import { getSourceApp } from "@/lib/source-apps";
import type { SharedItem } from "@/lib/types";

export function ItemPlayer({
  item,
  viewerId,
  returnTo,
  partnerName = null,
}: {
  item: SharedItem;
  viewerId: string;
  returnTo: string;
  partnerName?: string | null;
}) {
  const router = useRouter();
  const embed = embedUrl(item.url);
  const [failed, setFailed] = useState(!embed);
  const [watched, setWatched] = useState(item.status === "done");
  const marking = useRef(false);
  const app = getSourceApp(item.source_app);
  const mine = item.recipient_id === viewerId;
  const saved = item.mode === "save";

  async function markWatched() {
    if (!mine || watched || marking.current) return;
    marking.current = true;
    const response = await fetch(`/api/items/${item.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "done" }),
    });
    if (!response.ok) {
      marking.current = false;
      return;
    }
    setWatched(true);
    router.refresh();
  }

  const markRef = useRef(markWatched);
  useEffect(() => {
    markRef.current = markWatched;
  });

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (!messageSaysPlaying(event.data)) return;
      void markRef.current();
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-black">
      <div className="bg-foam px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-3">
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={() => router.push(returnTo)}
            className="text-sm font-medium text-ink"
          >
            Close
          </button>
        </div>
        <RichNotice
          senderName={item.sender_name || "Someone"}
          sourceApp={item.source_app}
          priority={item.priority}
          saved={saved && item.sender_id === viewerId}
        />
        {item.note ? <p className="mt-2 text-sm text-ink">{item.note}</p> : null}
        {partnerName && (
          <SendSavedButton itemId={item.id} partnerName={partnerName} />
        )}
      </div>
      <div className="relative min-h-0 flex-1">
        {embed && !failed ? (
          <iframe
            title={item.title || app.label}
            src={embed}
            className="h-full w-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            onLoad={(event) => {
              const frame = event.currentTarget;
              frame.contentWindow?.postMessage(
                JSON.stringify({ event: "listening", id: "sb", channel: "widget" }),
                "*",
              );
              frame.contentWindow?.postMessage(
                JSON.stringify({ method: "addEventListener", value: "play" }),
                "*",
              );
            }}
            onError={() => setFailed(true)}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center text-white">
            <p className="font-heading text-xl font-bold">
              This one opens in {app.label}
            </p>
            <p className="max-w-xs text-sm text-white/75">
              ShareBetter couldn&apos;t play it here, so it stays{" "}
              {watched ? "watched" : "unwatched"} until you say you&apos;ve seen it.{" "}
              {PRIORITY_META[item.priority].rowLabel} is the priority.
            </p>
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center rounded-xl bg-white px-5 font-semibold text-ink"
            >
              Open in {app.label}
            </a>
          </div>
        )}
        {mine && !watched && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] flex justify-center">
            <button
              type="button"
              onClick={() => void markWatched()}
              className="pointer-events-auto rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-ink"
            >
              I&apos;ve watched it
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function messageSaysPlaying(data: unknown) {
  const record = asRecord(data);
  if (!record) return false;
  if (record.event === "play") return true;
  if (record.event === "onStateChange" && record.info === 1) return true;
  if (record.event === "infoDelivery" && asRecord(record.info)?.playerState === 1) {
    return true;
  }
  return false;
}

function asRecord(data: unknown): Record<string, unknown> | null {
  if (typeof data === "string") {
    try {
      return asRecord(JSON.parse(data) as unknown);
    } catch {
      return null;
    }
  }
  if (data && typeof data === "object") return data as Record<string, unknown>;
  return null;
}
