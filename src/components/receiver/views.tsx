"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AppIcon } from "@/components/app-icon";
import { AppWithCircles } from "@/components/curved-circles";
import { SbLogo } from "@/components/sb-logo";
import { SendSavedButton } from "@/components/share/send-saved-button";
import {
  bucketByApp,
  groupItemsByCategory,
  itemsForPriority,
  type CategoryGroup,
} from "@/lib/ordering";
import { PRIORITY_META, PRIORITY_ORDER } from "@/lib/priorities";
import { getSourceApp } from "@/lib/source-apps";
import type { SharedItem } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SenderScreen({
  senderId,
  senderName,
  items,
  viewerId,
  app,
}: {
  senderId: string;
  senderName: string;
  items: SharedItem[];
  viewerId: string;
  app: string | null;
}) {
  const [panel, setPanel] = useState<"main" | "categories">("main");
  const appItems = app ? items.filter((item) => item.source_app === app) : items;
  const title = app ? getSourceApp(app).label : senderName;
  const senderHref = `/from/${encodeURIComponent(senderId)}`;
  const backHref = app ? senderHref : "/";

  return (
    <div className="mx-auto flex h-dvh w-full min-w-0 max-w-md flex-col overflow-x-clip overflow-y-hidden bg-foam">
      <header className="flex items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
        <div className="flex min-w-0 items-center gap-3">
          <SbLogo size={36} />
          <div className="min-w-0">
            <h1 className="truncate font-heading text-lg font-bold text-ink">{title}</h1>
            <p className="text-xs text-muted-foreground">
              {panel === "categories"
                ? "Immediate unwatched on top"
                : "Swipe right for categories"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Link href={backHref} className="text-sm text-muted-foreground">
            Back
          </Link>
          <button
            type="button"
            className="text-xs font-semibold text-ink"
            onClick={() => setPanel((current) => (current === "main" ? "categories" : "main"))}
          >
            {panel === "main" ? "Categories" : app ? "Rows" : "Apps"}
          </button>
        </div>
      </header>
      <SwipeDeck panel={panel} setPanel={setPanel}>
        <CategoryLanes
          items={appItems}
          viewerId={viewerId}
          showBadge={!app}
          sort="newest"
        />
        {app ? (
          <PriorityRows items={appItems} viewerId={viewerId} />
        ) : (
          <AppGrid senderId={senderId} items={items} />
        )}
      </SwipeDeck>
    </div>
  );
}

export function LibraryScreen({
  items,
  viewerId,
  partnerName = null,
  justSaved = false,
}: {
  items: SharedItem[];
  viewerId: string;
  partnerName?: string | null;
  justSaved?: boolean;
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full min-w-0 max-w-md flex-col bg-foam px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-safe">
      <header className="mb-4 flex min-w-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <SbLogo size={36} />
          <div className="min-w-0">
            <h1 className="truncate font-heading text-lg font-bold text-ink">Saved for me</h1>
            <p className="truncate text-xs text-muted-foreground">Hold a thumbnail for details</p>
          </div>
        </div>
        <Link href="/" className="shrink-0 text-sm text-muted-foreground">
          Back
        </Link>
      </header>
      {justSaved ? (
        <p className="mb-3 rounded-2xl bg-sb-yellow px-4 py-3 text-sm font-semibold text-ink">
          Saved for you only.
          {partnerName ? ` ${partnerName} will not see it unless you send it on.` : ""}
        </p>
      ) : partnerName && items.length > 0 ? (
        <p className="mb-3 text-sm text-ink">
          These stay on your phone. {partnerName} does not see them until you tap Send.
        </p>
      ) : null}
      {items.length === 0 ? (
        <Empty message="Nothing saved for you yet. On the Share screen, choose Save for me." />
      ) : (
        <CategoryLanes
          items={items}
          viewerId={viewerId}
          showBadge
          library
          sort="priority"
          partnerName={partnerName}
        />
      )}
    </div>
  );
}

function SwipeDeck({
  panel,
  setPanel,
  children,
}: {
  panel: "main" | "categories";
  setPanel: (panel: "main" | "categories") => void;
  children: [ReactNode, ReactNode];
}) {
  const start = useRef<{ x: number; y: number; row: HTMLElement | null; left: number } | null>(
    null,
  );
  return (
    <div
      className="min-h-0 w-full min-w-0 flex-1 overflow-hidden"
      onTouchStart={(event) => {
        const touch = event.touches[0];
        const row = (event.target as HTMLElement).closest("[data-row-scroll]") as HTMLElement | null;
        start.current = {
          x: touch.clientX,
          y: touch.clientY,
          row,
          left: row?.scrollLeft ?? 0,
        };
      }}
      onTouchEnd={(event) => {
        const origin = start.current;
        start.current = null;
        if (!origin) return;
        if (origin.x < 28 && panel === "main") return;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - origin.x;
        const dy = touch.clientY - origin.y;
        if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
        if (origin.row && dx < 0) return;
        if (origin.row && dx > 0 && origin.left > 6) return;
        setPanel(dx > 0 ? "categories" : "main");
      }}
    >
      <div
        className="flex h-full w-[200%] transition-transform duration-300 ease-out"
        style={{ transform: panel === "main" ? "translateX(-50%)" : "translateX(0)" }}
      >
        <div className="h-full w-1/2 min-w-0 overflow-y-auto px-4 pb-safe">
          {children[0]}
        </div>
        <div className="h-full w-1/2 min-w-0 overflow-y-auto px-4 pb-safe">
          {children[1]}
        </div>
      </div>
    </div>
  );
}

function AppGrid({ senderId, items }: { senderId: string; items: SharedItem[] }) {
  const buckets = bucketByApp(items);
  if (buckets.length === 0) {
    return <Empty message="Nothing from them yet." />;
  }
  return (
    <div className="grid grid-cols-3 gap-x-2 gap-y-6 pt-2">
      {buckets.map((bucket) => (
        <Link
          key={bucket.source_app}
          href={`/from/${encodeURIComponent(senderId)}/${bucket.source_app}`}
          className="flex flex-col items-start gap-1"
        >
          <AppWithCircles sourceApp={bucket.source_app} counts={bucket.counts} size={62} />
          <span
            className="block truncate text-center text-[11px] text-muted-foreground"
            style={{ width: 62 }}
          >
            {getSourceApp(bucket.source_app).label}
          </span>
        </Link>
      ))}
    </div>
  );
}

function PriorityRows({ items, viewerId }: { items: SharedItem[]; viewerId: string }) {
  return (
    <div className="space-y-4 pt-1">
      {PRIORITY_ORDER.map((priority) => {
        const row = itemsForPriority(items, priority);
        return (
          <section key={priority}>
            <h2
              className="mb-2 font-heading text-sm font-bold"
              style={{ color: PRIORITY_META[priority].color }}
            >
              {PRIORITY_META[priority].rowLabel}
            </h2>
            {row.length === 0 ? (
              <p className="text-xs text-muted-foreground">None yet</p>
            ) : (
              <div data-row-scroll className="row-scroll flex min-w-0 gap-2 overflow-x-auto pb-1">
                {row.map((item) => (
                  <Thumbnail key={item.id} item={item} viewerId={viewerId} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function CategoryLanes({
  items,
  viewerId,
  showBadge = false,
  library = false,
  sort,
  partnerName = null,
}: {
  items: SharedItem[];
  viewerId: string;
  showBadge?: boolean;
  library?: boolean;
  sort: "newest" | "priority";
  partnerName?: string | null;
}) {
  const groups = groupItemsByCategory(items, sort);
  if (groups.length === 0) return <Empty message="Nothing in this view yet." />;
  return (
    <div className="space-y-5 pt-1">
      {groups.map((group) => (
        <CategoryLane
          key={group.id}
          group={group}
          viewerId={viewerId}
          showBadge={showBadge}
          library={library}
          partnerName={partnerName}
        />
      ))}
    </div>
  );
}

function CategoryLane({
  group,
  viewerId,
  showBadge,
  library,
  partnerName = null,
}: {
  group: CategoryGroup;
  viewerId: string;
  showBadge: boolean;
  library: boolean;
  partnerName?: string | null;
}) {
  return (
    <section>
      <div className="mb-2 flex min-w-0 items-baseline justify-between gap-2">
        <h2 className="min-w-0 truncate font-heading text-base font-bold text-ink">{group.name}</h2>
        <span className="shrink-0 text-xs text-muted-foreground">
          {group.unwatched} unwatched
        </span>
      </div>
      <div data-row-scroll className="row-scroll flex min-w-0 gap-2 overflow-x-auto pb-1">
        {group.items.map((item) => (
          <div key={item.id} className="shrink-0">
            <Thumbnail
              item={item}
              viewerId={viewerId}
              showBadge={showBadge}
              library={library}
            />
            {library && partnerName && item.mode === "save" && item.sender_id === viewerId && (
              <SendSavedButton itemId={item.id} partnerName={partnerName} compact />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function Thumbnail({
  item,
  viewerId,
  showBadge = false,
  library = false,
}: {
  item: SharedItem;
  viewerId: string;
  showBadge?: boolean;
  library?: boolean;
}) {
  const router = useRouter();
  const [holding, setHolding] = useState(false);
  const [broken, setBroken] = useState(false);
  const timer = useRef<number | null>(null);
  const held = useRef(false);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const watched = item.status === "done";
  const color = PRIORITY_META[item.priority].color;

  function clearTimer() {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  }

  return (
    <>
      <button
        type="button"
        className="hold-target shrink-0 text-left"
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          origin.current = { x: event.clientX, y: event.clientY };
          held.current = false;
          clearTimer();
          timer.current = window.setTimeout(() => {
            held.current = true;
            setHolding(true);
          }, 420);
        }}
        onPointerMove={(event) => {
          if (!origin.current || held.current) return;
          if (
            Math.abs(event.clientX - origin.current.x) > 8 ||
            Math.abs(event.clientY - origin.current.y) > 8
          ) {
            clearTimer();
          }
        }}
        onPointerUp={() => {
          clearTimer();
          setHolding(false);
        }}
        onPointerCancel={() => {
          clearTimer();
          setHolding(false);
        }}
        onClick={() => {
          if (held.current) {
            held.current = false;
            return;
          }
          router.push(`/items/${item.id}`);
        }}
      >
        <span
          className={cn("block rounded-2xl p-1", watched && "p-0")}
          style={{ backgroundColor: watched ? "transparent" : color }}
        >
          <span className="relative block h-36 w-24 overflow-hidden rounded-xl bg-secondary">
            {item.thumbnail_url && !broken ? (
              // User-supplied remote thumbnails are arbitrary hosts.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.thumbnail_url}
                alt=""
                className="h-full w-full object-cover"
                onError={() => setBroken(true)}
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center">
                <AppIcon sourceApp={item.source_app} size={36} />
              </span>
            )}
            {showBadge && (
              <span className="absolute right-1 bottom-1">
                <AppIcon sourceApp={item.source_app} size={20} />
              </span>
            )}
          </span>
        </span>
        <span className="mt-1 block w-24 truncate text-[11px] text-muted-foreground">
          {item.title || getSourceApp(item.source_app).label}
        </span>
      </button>
      {holding &&
        typeof document !== "undefined" &&
        createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6">
          <div className="w-full max-w-xs rounded-3xl bg-white p-4 shadow-xl">
            <div
              className="overflow-hidden rounded-2xl"
              style={{ backgroundColor: watched ? "transparent" : color }}
            >
              <div className="m-1 overflow-hidden rounded-xl bg-secondary">
                {item.thumbnail_url && !broken ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.thumbnail_url} alt="" className="aspect-[3/4] w-full object-cover" />
                ) : (
                  <div className="flex aspect-[3/4] items-center justify-center">
                    <AppIcon sourceApp={item.source_app} size={64} />
                  </div>
                )}
              </div>
            </div>
            <p className="mt-3 font-heading text-sm font-semibold text-ink">
              {formatSentAt(item.created_at)}
            </p>
            {item.note ? <p className="mt-2 text-sm text-ink">{item.note}</p> : null}
            {library && (
              <dl className="mt-2 space-y-1 text-sm text-ink">
                <div>From {originLabel(item, viewerId)}</div>
                <div>{item.category_name || "Uncategorized"}</div>
                <div>{PRIORITY_META[item.priority].rowLabel}</div>
              </dl>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

function Empty({ message }: { message: string }) {
  return (
    <p className="rounded-2xl bg-white px-4 py-10 text-center text-sm text-muted-foreground">
      {message}
    </p>
  );
}

function originLabel(item: SharedItem, viewerId: string) {
  const origin = item.original_sender_id || item.sender_id;
  if (origin === viewerId) return "self";
  return item.original_sender_name || item.sender_name || "someone";
}

function formatSentAt(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
