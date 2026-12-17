"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { PersonAvatar } from "@/components/person-avatar";
import { SbLogo } from "@/components/sb-logo";
import { normalizeShareUrl } from "@/lib/embed";
import { PRIORITY_META, PRIORITY_ORDER } from "@/lib/priorities";
import { defaultRecipientId, errorFromResponse, isSaveForSelf } from "@/lib/share-target";
import { detectSourceApp, getSourceApp } from "@/lib/source-apps";
import type { Category, Priority, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

const SAVE_FAILED = "Could not save that. Try again.";

export function ShareFlow({
  viewer,
  partner,
  categories: initialCategories,
  initialUrl = "",
}: {
  viewer: Profile;
  partner: Profile | null;
  categories: Category[];
  initialUrl?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [url, setUrl] = useState(initialUrl);
  const [recipientId, setRecipientId] = useState(() =>
    defaultRecipientId(viewer.id, partner?.id),
  );
  const [categories, setCategories] = useState(initialCategories);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [priority, setPriority] = useState<Priority | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const busy = useRef(false);

  const category = categories.find((item) => item.id === categoryId) ?? null;
  const normalized = normalizeShareUrl(url);
  const source = normalized ? getSourceApp(detectSourceApp(normalized)) : null;
  const saving = isSaveForSelf(viewer.id, recipientId);
  const actionLabel = saving ? "Save for me" : `Send to ${partner?.display_name ?? "them"}`;

  async function addCategory(event: FormEvent) {
    event.preventDefault();
    if (!newCategory.trim()) return;
    setError(null);
    try {
      const response = await fetch("/api/categories", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: newCategory }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        category?: Category;
      } | null;
      if (!response.ok || !data?.category) {
        setError(data?.error?.trim() || "Could not add that category");
        return;
      }
      const created = data.category;
      setCategories((current) =>
        current.some((item) => item.id === created.id) ? current : [...current, created],
      );
      setCategoryId(created.id);
      setPriority(null);
      setNewCategory("");
    } catch {
      setError("Could not add that category. Check your connection and try again.");
    }
  }

  async function send() {
    if (busy.current) return;
    if (!normalized) {
      setError("Paste a link first");
      return;
    }
    if (!category || !priority) {
      setError("Choose a category and a priority");
      return;
    }
    if (!saving && (!partner || recipientId !== partner.id)) {
      setError("Choose yourself or the person you're paired with");
      return;
    }
    busy.current = true;
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/api/items", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          url: normalized,
          recipientId: saving ? viewer.id : partner?.id,
          categoryId: category.id,
          priority,
          mode: saving ? "save" : "share",
          sourceApp: detectSourceApp(normalized),
          note: note.trim(),
        }),
      });
      if (!response.ok) {
        setError(await errorFromResponse(response, SAVE_FAILED));
        return;
      }
      startTransition(() => {
        router.push(saving ? "/me?saved=1" : "/?sent=1");
        router.refresh();
      });
    } catch {
      setError("Could not save that. Check your connection and try again.");
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  const showTopError = Boolean(error) && (!category || !priority);

  return (
    <div className="mx-auto flex h-dvh w-full min-w-0 max-w-md flex-col overflow-x-clip overflow-y-hidden bg-foam">
      <header className="flex min-w-0 items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex min-w-0 items-center gap-3">
          <SbLogo size={36} />
          <div className="min-w-0">
            <p className="font-heading text-base font-bold text-ink">Share</p>
            <p className="truncate text-xs text-muted-foreground">
              {source ? source.label : "Paste a link"}
            </p>
          </div>
        </div>
        <Link href="/" className="shrink-0 text-sm text-muted-foreground">
          Cancel
        </Link>
      </header>

      <div className="min-w-0 px-4 pt-4">
        <input
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            setError(null);
          }}
          placeholder="Paste a link"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          className="h-12 w-full min-w-0 max-w-full rounded-xl border border-border bg-white px-3 text-sm outline-none"
        />
      </div>

      {showTopError && (
        <p role="alert" className="min-w-0 px-4 pt-2 text-sm font-semibold text-destructive">
          {error}
        </p>
      )}

      <div className="min-w-0 px-4 pt-3">
        <DestinationBanner
          saving={saving}
          partner={partner}
          onSaveForMe={() => {
            setRecipientId(viewer.id);
            setError(null);
          }}
          onSendToPartner={() => {
            if (!partner) return;
            setRecipientId(partner.id);
            setError(null);
          }}
        />
      </div>

      {!category && (
        <div className="mt-3 min-h-0 min-w-0 flex-1 space-y-2 overflow-y-auto px-4 pb-safe-scroll">
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCategoryId(item.id);
                setPriority(null);
                setError(null);
              }}
              className="flex h-12 w-full min-w-0 items-center rounded-2xl bg-white px-4 text-left font-heading font-semibold text-ink shadow-sm"
            >
              <span className="truncate">{item.name}</span>
            </button>
          ))}
          {categories.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Add the first category below.
            </p>
          )}
          <form onSubmit={addCategory} className="min-w-0 pt-1">
            <div className="flex min-w-0 gap-2 rounded-2xl border border-border bg-white p-2 shadow-sm">
              <input
                value={newCategory}
                onChange={(event) => setNewCategory(event.target.value)}
                placeholder="New category"
                className="h-11 min-w-0 flex-1 rounded-xl bg-transparent px-2 text-sm outline-none"
              />
              <button
                type="submit"
                className="h-11 shrink-0 rounded-xl bg-ink px-4 font-semibold text-foam"
              >
                Add
              </button>
            </div>
          </form>
        </div>
      )}

      {category && (
        <div className="mt-3 min-h-0 min-w-0 flex-1 overflow-y-auto px-4 pb-safe-scroll">
          <button
            type="button"
            onClick={() => {
              setCategoryId(null);
              setPriority(null);
              setError(null);
            }}
            className="mb-4 inline-flex h-10 max-w-full items-center truncate rounded-full bg-ink px-4 font-heading text-sm font-semibold text-foam"
          >
            {category.name}
          </button>
          <div className="w-full min-w-0 max-w-full" style={{ containerType: "inline-size" }}>
            {PRIORITY_ORDER.map((value) => {
              const chosen = priority === value;
              const hidden = priority !== null && !chosen;
              return (
                <div
                  key={value}
                  className={cn(
                    "grid transition-all duration-500 ease-out",
                    hidden && "pointer-events-none",
                  )}
                  style={{
                    gridTemplateRows: hidden ? "0fr" : "1fr",
                    opacity: hidden ? 0 : 1,
                    marginTop: hidden ? 0 : 8,
                  }}
                >
                  <div className="overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        setPriority(chosen ? null : value);
                        setError(null);
                      }}
                      className="ml-auto block rounded-2xl px-4 py-3 text-left font-heading text-base font-semibold text-white shadow-sm transition-transform duration-500 ease-out"
                      style={{
                        backgroundColor: PRIORITY_META[value].color,
                        width: "78cqi",
                        transform: chosen ? "translateX(-22cqi)" : "translateX(0)",
                      }}
                    >
                      {PRIORITY_META[value].sendLabel}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {priority && (
            <div className="mt-4 space-y-3">
              <input
                value={note}
                onChange={(event) => setNote(event.target.value.slice(0, 280))}
                placeholder="Add a note (optional)"
                className="h-12 w-full min-w-0 rounded-xl border border-border bg-white px-3 text-sm outline-none"
              />
              {error && (
                <p role="alert" className="text-sm font-semibold text-destructive">
                  {error}
                </p>
              )}
              <button
                type="button"
                disabled={sending || pending}
                onClick={() => void send()}
                className="animate-rise flex h-12 w-full min-w-0 items-center justify-center rounded-2xl bg-sb-yellow px-4 font-heading text-base font-bold text-ink disabled:opacity-50"
              >
                <span className="truncate">
                  {sending || pending ? (saving ? "Saving…" : "Sending…") : actionLabel}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DestinationBanner({
  saving,
  partner,
  onSaveForMe,
  onSendToPartner,
}: {
  saving: boolean;
  partner: Profile | null;
  onSaveForMe: () => void;
  onSendToPartner: () => void;
}) {
  if (!saving && partner) {
    return (
      <div
        role="status"
        className="min-w-0 rounded-2xl border-2 border-ink bg-white px-3 py-3 shadow-sm"
      >
        <div className="flex min-w-0 items-center gap-3">
          <PersonAvatar name={partner.display_name} size={44} />
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wide text-ink uppercase">Sending to</p>
            <p className="truncate font-heading text-lg font-bold text-ink">
              {partner.display_name}
            </p>
          </div>
        </div>
        <p className="mt-2 text-sm font-semibold text-ink">They will see this in their queue.</p>
        <button
          type="button"
          onClick={onSaveForMe}
          className="mt-3 flex min-h-10 w-full items-center justify-center rounded-xl border border-border bg-foam px-3 py-2 text-sm font-semibold text-ink"
        >
          Save for me instead
        </button>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="min-w-0 rounded-2xl border-2 border-ink bg-sb-yellow px-3 py-3 shadow-sm"
    >
      <p className="font-heading text-lg font-bold text-ink">Saving for you only</p>
      <p className="mt-1 text-sm font-semibold text-ink">
        {partner
          ? `${partner.display_name} will not see this.`
          : "This stays in your library. Pair with your spouse to send it to them."}
      </p>
      {partner && (
        <button
          type="button"
          onClick={onSendToPartner}
          className="mt-3 flex min-h-10 w-full min-w-0 items-center justify-center rounded-xl bg-ink px-3 py-2 text-sm font-semibold text-foam"
        >
          <span className="truncate">Send to {partner.display_name} instead</span>
        </button>
      )}
    </div>
  );
}
