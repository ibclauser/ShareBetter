"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppIcon } from "@/components/app-icon";
import { PersonaSwitcher } from "@/components/persona-switcher";
import { PriorityCircles } from "@/components/priority-circles";
import { SbLogo } from "@/components/sb-logo";
import { Button } from "@/components/ui/button";
import type { DemoPersona } from "@/lib/data";
import { PRIORITY_META, PRIORITY_ORDER } from "@/lib/priorities";
import { getSourceApp } from "@/lib/source-apps";
import type { AppBucket, Profile, SharedItem } from "@/lib/types";
import { cn } from "@/lib/utils";

type Tab = "app" | "category" | "priority";

export function HomeShell({
  viewer,
  persona,
  items,
  buckets,
  mode,
}: {
  viewer: Profile;
  persona: DemoPersona | null;
  items: SharedItem[];
  buckets: AppBucket[];
  mode: "share" | "save";
}) {
  const [tab, setTab] = useState<Tab>("app");

  const byCategory = useMemo(() => {
    const map = new Map<string, SharedItem[]>();
    for (const item of items) {
      const key = item.category_name || "Uncategorized";
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [items]);

  return (
    <div className="mx-auto flex min-h-[100svh] w-full max-w-md flex-col bg-foam px-4 pb-28 pt-5">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <SbLogo size={44} />
          <div>
            <p className="font-heading text-lg font-bold tracking-tight text-ink">
              ShareBetter
            </p>
            <p className="text-xs text-muted-foreground">
              {mode === "save" ? "Saved for me" : "Shared with me"}
            </p>
          </div>
        </div>
        <PersonaSwitcher persona={persona} name={viewer.display_name} />
      </header>

      <div className="mb-4 flex rounded-xl bg-secondary p-1">
        {(
          [
            ["app", "By App"],
            ["category", "By Category"],
            ["priority", "By Priority"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "flex-1 rounded-lg px-2 py-2 text-sm font-medium transition",
              tab === id
                ? "bg-white text-ink shadow-sm"
                : "text-muted-foreground hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mb-4 flex gap-2">
        <Link
          href="/"
          className={cn(
            "rounded-full px-3 py-1 text-xs font-semibold",
            mode === "share"
              ? "bg-ink text-foam"
              : "bg-secondary text-muted-foreground",
          )}
        >
          Shared with me
        </Link>
        <Link
          href="/?mode=save"
          className={cn(
            "rounded-full px-3 py-1 text-xs font-semibold",
            mode === "save"
              ? "bg-ink text-foam"
              : "bg-secondary text-muted-foreground",
          )}
        >
          Saved for me
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="animate-rise flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-white/70 px-6 py-16 text-center">
          <SbLogo size={64} />
          <p className="mt-4 font-heading text-xl font-bold text-ink">
            Queue is clear
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Share something from any app, or save it for yourself.
          </p>
        </div>
      ) : (
        <>
          {tab === "app" && (
            <div className="animate-rise grid grid-cols-4 gap-x-3 gap-y-5">
              {buckets.map((bucket) => (
                <Link
                  key={bucket.source_app}
                  href={`/inbox/${bucket.source_app}?mode=${mode}`}
                  className="relative flex flex-col items-center gap-2"
                >
                  <div className="relative">
                    <AppIcon sourceApp={bucket.source_app} size={58} />
                    <div className="absolute -right-2 top-0">
                      <PriorityCircles counts={bucket.counts} size="sm" />
                    </div>
                  </div>
                  <span className="max-w-[72px] truncate text-center text-[11px] text-muted-foreground">
                    {getSourceApp(bucket.source_app).label}
                  </span>
                </Link>
              ))}
            </div>
          )}

          {tab === "category" && (
            <div className="animate-rise space-y-3">
              {byCategory.map(([name, list]) => (
                <div
                  key={name}
                  className="rounded-2xl bg-white px-4 py-3 shadow-sm"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="font-heading text-base font-semibold text-ink">
                      {name}
                    </h2>
                    <span className="text-xs text-muted-foreground">
                      {list.length} unwatched
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {list.map((item) => (
                      <ItemRow key={item.id} item={item} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {tab === "priority" && (
            <div className="animate-rise space-y-4">
              {PRIORITY_ORDER.map((priority) => {
                const list = items.filter((i) => i.priority === priority);
                if (list.length === 0) return null;
                return (
                  <div key={priority}>
                    <div className="mb-2 flex items-center gap-2">
                      <span
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                        style={{
                          backgroundColor: PRIORITY_META[priority].color,
                        }}
                      >
                        {list.length}
                      </span>
                      <h2 className="font-heading text-base font-semibold text-ink">
                        {PRIORITY_META[priority].label}
                      </h2>
                    </div>
                    <ul className="space-y-2">
                      {list.map((item) => (
                        <ItemRow key={item.id} item={item} />
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border/70 bg-foam/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-md gap-2">
          <Button
            render={<Link href="/share" />}
            nativeButton={false}
            className="h-11 flex-1 rounded-xl bg-sb-yellow font-semibold text-ink hover:bg-sb-yellow/90"
          >
            Share something
          </Button>
        </div>
      </div>
    </div>
  );
}

function ItemRow({ item }: { item: SharedItem }) {
  return (
    <li>
      <Link
        href={`/items/${item.id}`}
        className="flex items-center gap-3 rounded-xl bg-foam px-3 py-2 transition hover:bg-secondary"
      >
        <AppIcon sourceApp={item.source_app} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">
            {item.title || item.url}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {item.sender_name ? `from ${item.sender_name}` : item.source_app}
            {item.category_name ? ` · ${item.category_name}` : ""}
          </p>
        </div>
        <span
          className="h-3 w-3 shrink-0 rounded-full"
          style={{ backgroundColor: PRIORITY_META[item.priority].color }}
        />
      </Link>
    </li>
  );
}
