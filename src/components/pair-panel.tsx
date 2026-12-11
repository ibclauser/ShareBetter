"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function PairPanel({
  initialCode = "",
  creatorName = "",
}: {
  initialCode?: string;
  creatorName?: string;
}) {
  const router = useRouter();
  const [code, setCode] = useState(formatCode(initialCode));
  const [created, setCreated] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);

  async function createInvite() {
    setPending(true);
    setError(null);
    const response = await fetch("/api/invites", { method: "POST" });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not create an invite");
      return;
    }
    setCreated(data.code as string);
  }

  async function accept(raw: string) {
    setPending(true);
    setError(null);
    const response = await fetch("/api/invites/accept", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: raw }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not accept that invite");
      return;
    }
    router.push("/");
    router.refresh();
  }

  const shareLink =
    created && typeof window !== "undefined"
      ? `${window.location.origin}/invite/${created}`
      : "";

  return (
    <section className="min-w-0 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="font-heading text-base font-bold text-ink">
        {creatorName ? `${creatorName} invited you` : "Pair with your spouse"}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        One of you creates a code. The other accepts it. Then you share one private queue.
      </p>

      {created ? (
        <div className="mt-4 space-y-3">
          <p className="max-w-full break-all font-heading text-3xl font-bold tracking-[0.2em] text-ink">
            {formatCode(created)}
          </p>
          <p className="break-all text-sm text-muted-foreground">{shareLink}</p>
          <button
            type="button"
            className="h-11 w-full rounded-xl bg-ink font-semibold text-foam"
            onClick={async () => {
              const text = `${formatCode(created)}\n${shareLink}`;
              try {
                await navigator.clipboard.writeText(text);
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? "Copied" : "Copy invite"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={createInvite}
          className="mt-4 h-11 w-full rounded-xl bg-sb-yellow font-semibold text-ink"
        >
          Create an invite
        </button>
      )}

      <form
        className="mt-4 flex min-w-0 gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void accept(code);
        }}
      >
        <input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="Enter a code"
          autoCapitalize="characters"
          className="h-11 min-w-0 max-w-full flex-1 rounded-xl border border-border bg-foam px-3 text-sm tracking-widest outline-none"
        />
        <button
          type="submit"
          disabled={pending || code.replace(/[^A-Z0-9]/g, "").length < 6}
          className="h-11 shrink-0 rounded-xl bg-ink px-4 font-semibold text-foam disabled:opacity-40"
        >
          Accept
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </section>
  );
}

function formatCode(value: string) {
  const clean = value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  if (clean.length <= 3) return clean;
  return `${clean.slice(0, 3)}-${clean.slice(3, 6)}`;
}
