"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import { PersonAvatar } from "@/components/person-avatar";
import { SbLogo } from "@/components/sb-logo";
import { normalizeShareUrl } from "@/lib/embed";
import { PRIORITY_META, PRIORITY_ORDER } from "@/lib/priorities";
import { detectSourceApp, getSourceApp } from "@/lib/source-apps";
import type { Category, Priority, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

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
  const [contactId, setContactId] = useState<string | null>(null);
  const [categories, setCategories] = useState(initialCategories);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [priority, setPriority] = useState<Priority | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [error, setError] = useState<string | null>(null);

  const people = useMemo(
    () => [
      { ...viewer, self: true },
      ...(partner ? [{ ...partner, self: false }] : []),
    ],
    [viewer, partner],
  );
  const contact = people.find((person) => person.id === contactId) ?? null;
  const category = categories.find((item) => item.id === categoryId) ?? null;
  const normalized = normalizeShareUrl(url);
  const source = normalized ? getSourceApp(detectSourceApp(normalized)) : null;

  function chooseContact(id: string) {
    if (!normalized) {
      setError("Paste a link first");
      return;
    }
    setError(null);
    setContactId(id);
    setCategoryId(null);
    setPriority(null);
  }

  async function addCategory(event: FormEvent) {
    event.preventDefault();
    if (!newCategory.trim()) return;
    const response = await fetch("/api/categories", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: newCategory }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Could not add that category");
      return;
    }
    setCategories((current) =>
      current.some((item) => item.id === data.category.id)
        ? current
        : [...current, data.category],
    );
    setCategoryId(data.category.id);
    setPriority(null);
    setNewCategory("");
    setError(null);
  }

  async function send() {
    if (!contact || !category || !priority || !normalized) {
      setError("Choose a person, a category, and a priority");
      return;
    }
    setError(null);
    const response = await fetch("/api/items", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        url: normalized,
        recipientId: contact.id,
        categoryId: category.id,
        priority,
        mode: contact.self ? "save" : "share",
        sourceApp: detectSourceApp(normalized),
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Send failed");
      return;
    }
    startTransition(() => {
      router.push(contact.self ? "/me" : "/");
      router.refresh();
    });
  }

  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col bg-foam">
      <header className="flex items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-3">
          <SbLogo size={36} />
          <div>
            <p className="font-heading text-base font-bold text-ink">Share</p>
            <p className="text-xs text-muted-foreground">
              {source ? source.label : "Paste a link"}
            </p>
          </div>
        </div>
        <Link href="/" className="text-sm text-muted-foreground">
          Cancel
        </Link>
      </header>

      <div className="px-4 pt-4">
        <input
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="Paste a link"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          className="h-12 w-full rounded-xl border border-border bg-white px-3 text-sm outline-none"
        />
      </div>

      <div className="px-4 pt-3">
        {contact ? (
          <button
            type="button"
            onClick={() => {
              setContactId(null);
              setCategoryId(null);
              setPriority(null);
            }}
            className="flex w-full items-center gap-3 rounded-2xl bg-white px-3 py-2.5 text-left shadow-sm"
          >
            <PersonAvatar name={contact.display_name} self={contact.self} size={44} />
            <span className="min-w-0">
              <span className="block font-heading font-semibold text-ink">
                {contact.display_name}
              </span>
              <span className="text-xs text-muted-foreground">
                {contact.self ? "Saving for me" : "Sending to them"} · change
              </span>
            </span>
          </button>
        ) : (
          <div className="space-y-2">
            {people.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => chooseContact(person.id)}
                className="flex w-full items-center gap-3 rounded-2xl bg-white px-3 py-3 text-left shadow-sm active:scale-[0.99]"
              >
                <PersonAvatar name={person.display_name} self={person.self} />
                <span>
                  <span className="block font-heading text-base font-semibold text-ink">
                    {person.display_name}
                  </span>
                  {person.self && (
                    <span className="text-xs text-muted-foreground">Save for me</span>
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {contact && !category && (
        <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-2">
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCategoryId(item.id);
                setPriority(null);
                setError(null);
              }}
              className="flex h-12 w-full items-center rounded-2xl bg-white px-4 text-left font-heading font-semibold text-ink shadow-sm"
            >
              {item.name}
            </button>
          ))}
          {categories.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Add the first category below.
            </p>
          )}
        </div>
      )}

      {contact && category && (
        <div className="mt-3 flex-1 overflow-y-auto px-4">
          <button
            type="button"
            onClick={() => {
              setCategoryId(null);
              setPriority(null);
            }}
            className="mb-4 inline-flex h-10 items-center rounded-full bg-ink px-4 font-heading text-sm font-semibold text-foam"
          >
            {category.name}
          </button>
          <div className="w-full" style={{ containerType: "inline-size" }}>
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
                      onClick={() => setPriority(chosen ? null : value)}
                      className={cn(
                        "ml-auto block rounded-2xl px-4 py-3 text-left font-heading text-base font-semibold text-white shadow-sm transition-transform duration-500 ease-out",
                      )}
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
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={pending}
                onClick={() => void send()}
                className="animate-rise h-12 rounded-2xl bg-sb-yellow px-6 font-heading text-base font-bold text-ink disabled:opacity-50"
              >
                {pending ? "Sending…" : "Send Now"}
              </button>
            </div>
          )}
        </div>
      )}

      {contact && !category && (
        <form
          onSubmit={addCategory}
          className="shrink-0 border-t border-border bg-foam px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex gap-2 rounded-2xl border border-border bg-white p-2 shadow-sm">
            <input
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              placeholder="New category"
              className="h-11 min-w-0 flex-1 rounded-xl bg-transparent px-2 text-sm outline-none"
            />
            <button
              type="submit"
              className="h-11 rounded-xl bg-ink px-4 font-semibold text-foam"
            >
              Add
            </button>
          </div>
        </form>
      )}

      {error && (
        <p className="px-4 py-2 text-sm text-destructive">{error}</p>
      )}
      {!contact && <div className="flex-1" />}
    </div>
  );
}
