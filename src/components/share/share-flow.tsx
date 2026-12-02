"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { SbLogo } from "@/components/sb-logo";
import { Button } from "@/components/ui/button";
import { PRIORITY_META, PRIORITY_ORDER } from "@/lib/priorities";
import { detectSourceApp, getSourceApp } from "@/lib/source-apps";
import type { Category, Priority, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

type Step = "contacts" | "category" | "priority" | "confirm";

export function ShareFlow({
  viewer,
  contacts,
  categories: initialCategories,
  initialUrl = "",
}: {
  viewer: Profile;
  contacts: Profile[];
  categories: Category[];
  initialUrl?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [step, setStep] = useState<Step>("contacts");
  const [url, setUrl] = useState(initialUrl);
  const [mode, setMode] = useState<"share" | "save" | null>(null);
  const [recipient, setRecipient] = useState<Profile | null>(null);
  const [categories, setCategories] = useState(initialCategories);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [priority, setPriority] = useState<Priority | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [error, setError] = useState<string | null>(null);

  const sourceApp = useMemo(
    () => (url ? detectSourceApp(url) : "link"),
    [url],
  );
  const selectedCategory = categories.find((c) => c.id === categoryId) ?? null;

  async function addCategory() {
    if (!newCategory.trim()) return;
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: newCategory }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not add category");
      return;
    }
    setCategories((prev) => [...prev, data.category]);
    setCategoryId(data.category.id);
    setNewCategory("");
  }

  async function send() {
    setError(null);
    if (!url.trim() || !priority || !mode) {
      setError("Missing required fields");
      return;
    }
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        url: url.trim(),
        recipientId: mode === "save" ? viewer.id : recipient?.id,
        categoryId,
        priority,
        mode,
        sourceApp,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Send failed");
      return;
    }
    startTransition(() => {
      router.push(mode === "save" ? "/?mode=save" : "/");
      router.refresh();
    });
  }

  return (
    <div className="mx-auto flex min-h-[100svh] w-full max-w-md flex-col bg-foam px-4 pb-10 pt-5">
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SbLogo size={36} />
          <div>
            <p className="font-heading text-base font-bold text-ink">Share</p>
            <p className="text-xs text-muted-foreground">
              {step === "contacts" && "Who is this for?"}
              {step === "category" && "Pick a category"}
              {step === "priority" && "How urgent?"}
              {step === "confirm" && "Confirm and send"}
            </p>
          </div>
        </div>
        <Link href="/" className="text-sm text-muted-foreground hover:text-ink">
          Cancel
        </Link>
      </header>

      {step === "contacts" && (
        <div className="animate-rise space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">
              Link to share
            </span>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…"
              className="h-11 w-full rounded-xl border border-border bg-white px-3 text-sm outline-none ring-sb-red/30 focus:ring-3"
            />
          </label>
          {url.trim() && (
            <p className="text-xs text-muted-foreground">
              Detected source: {getSourceApp(sourceApp).label}
            </p>
          )}

          <button
            type="button"
            disabled={!url.trim()}
            onClick={() => {
              setMode("save");
              setRecipient(null);
              setStep("category");
            }}
            className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left shadow-sm transition hover:bg-secondary disabled:opacity-40"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sb-yellow text-lg font-bold text-ink">
              ↓
            </span>
            <span>
              <span className="block font-heading font-semibold text-ink">
                Save it for me
              </span>
              <span className="text-xs text-muted-foreground">
                Personal SaveBetter queue
              </span>
            </span>
          </button>

          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Contacts
            </p>
            {contacts.length === 0 ? (
              <p className="rounded-2xl bg-white px-4 py-6 text-sm text-muted-foreground">
                No paired contact yet. Demo seed connects Dan ↔ Melody.
              </p>
            ) : (
              contacts.map((contact) => (
                <button
                  key={contact.id}
                  type="button"
                  disabled={!url.trim()}
                  onClick={() => {
                    setMode("share");
                    setRecipient(contact);
                    setStep("category");
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left shadow-sm transition hover:bg-secondary disabled:opacity-40"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-sm font-bold text-foam">
                    {contact.display_name.slice(0, 1)}
                  </span>
                  <span className="font-heading font-semibold text-ink">
                    {contact.display_name}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {step === "category" && (
        <div className="animate-rise space-y-4">
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(category.id)}
                className={cn(
                  "rounded-full px-3 py-2 text-sm font-medium transition",
                  categoryId === category.id
                    ? "bg-ink text-foam"
                    : "bg-white text-ink shadow-sm hover:bg-secondary",
                )}
              >
                {category.name}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="+ Add category"
              className="h-10 flex-1 rounded-xl border border-border bg-white px-3 text-sm outline-none"
            />
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl"
              onClick={addCategory}
            >
              Add
            </Button>
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 flex-1 rounded-xl"
              onClick={() => setStep("contacts")}
            >
              Back
            </Button>
            <Button
              type="button"
              className="h-11 flex-1 rounded-xl bg-ink text-foam"
              disabled={!categoryId}
              onClick={() => setStep("priority")}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {step === "priority" && (
        <div className="animate-rise space-y-3">
          {PRIORITY_ORDER.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setPriority(value)}
              className={cn(
                "flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition",
                priority === value
                  ? "ring-2 ring-ink"
                  : "bg-white shadow-sm hover:bg-secondary",
              )}
              style={{
                backgroundColor:
                  priority === value
                    ? PRIORITY_META[value].color
                    : undefined,
                color: priority === value ? "#fff" : undefined,
              }}
            >
              <span className="font-heading font-semibold">
                {PRIORITY_META[value].label}
              </span>
              <span
                className="h-4 w-4 rounded-full"
                style={{ backgroundColor: PRIORITY_META[value].color }}
              />
            </button>
          ))}
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 flex-1 rounded-xl"
              onClick={() => setStep("category")}
            >
              Back
            </Button>
            <Button
              type="button"
              className="h-11 flex-1 rounded-xl bg-ink text-foam"
              disabled={!priority}
              onClick={() => setStep("confirm")}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {step === "confirm" && priority && mode && (
        <div className="animate-rise space-y-5">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {mode === "save" ? "Saving for" : "Sending to"}
            </p>
            <p className="mt-1 font-heading text-2xl font-bold text-ink">
              {mode === "save"
                ? "Me"
                : recipient?.display_name || "Contact"}
            </p>
            <div className="mt-4 space-y-2 text-sm">
              <p>
                <span className="text-muted-foreground">Category: </span>
                {selectedCategory?.name || "—"}
              </p>
              <p className="flex items-center gap-2">
                <span className="text-muted-foreground">Priority:</span>
                <span
                  className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold text-white"
                  style={{ backgroundColor: PRIORITY_META[priority].color }}
                >
                  {PRIORITY_META[priority].label}
                </span>
              </p>
              <p className="truncate">
                <span className="text-muted-foreground">Link: </span>
                {url}
              </p>
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 flex-1 rounded-xl"
              onClick={() => setStep("priority")}
            >
              Back
            </Button>
            <Button
              type="button"
              className="h-11 flex-1 rounded-xl bg-sb-yellow font-semibold text-ink hover:bg-sb-yellow/90"
              disabled={pending}
              onClick={send}
            >
              {mode === "save" ? "Save" : "Send"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
