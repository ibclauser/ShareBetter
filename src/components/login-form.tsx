"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { SbLogo } from "@/components/sb-logo";

export function LoginForm({
  nextPath,
  initialError = "",
  demo = false,
}: {
  nextPath: string;
  initialError?: string;
  demo?: boolean;
}) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [delivery, setDelivery] = useState<"email" | "log" | "">("");
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);

  async function requestCode(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, displayName, next: nextPath }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not send a code");
      return;
    }
    setDevCode(data.devCode || "");
    setDelivery(data.delivery || "log");
    setStep("code");
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, code, next: nextPath }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error || "That code didn't work");
      return;
    }
    window.location.assign(data.next || "/");
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-foam px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="mb-8 flex items-center gap-3">
        <SbLogo size={56} />
        <div>
          <h1 className="font-heading text-2xl font-bold text-ink">ShareBetter</h1>
          <p className="text-sm text-muted-foreground">share it like you love them</p>
        </div>
      </div>

      {step === "email" ? (
        <form onSubmit={requestCode} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-12 w-full rounded-xl border border-border bg-white px-3 text-base outline-none"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">
              Your name
            </span>
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="What your spouse should call you"
              autoComplete="name"
              className="h-12 w-full rounded-xl border border-border bg-white px-3 text-base outline-none"
            />
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="h-12 w-full rounded-xl bg-sb-yellow font-heading text-base font-bold text-ink disabled:opacity-50"
          >
            {pending ? "Sending…" : "Email me a code"}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {delivery === "email"
              ? `Enter the code we sent to ${email}, or open the link in that email.`
              : devCode
                ? `Development mode: the code is also in the server console.`
                : `Email isn't configured yet. The code was written to the server log for ${email}.`}
          </p>
          {devCode && (
            <p className="rounded-xl bg-sb-yellow px-4 py-3 font-heading text-2xl font-bold tracking-[0.3em] text-ink">
              {devCode}
            </p>
          )}
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Code</span>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              required
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              className="h-12 w-full rounded-xl border border-border bg-white px-3 text-center font-heading text-2xl tracking-[0.4em] outline-none"
            />
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={pending || code.length !== 6}
            className="h-12 w-full rounded-xl bg-ink font-heading text-base font-bold text-foam disabled:opacity-50"
          >
            {pending ? "Signing in…" : "Sign in"}
          </button>
          <button
            type="button"
            className="w-full text-sm text-muted-foreground"
            onClick={() => {
              setStep("email");
              setCode("");
              setError("");
            }}
          >
            Use a different email
          </button>
        </form>
      )}

      {demo && (
        <Link href="/" className="mt-8 text-center text-sm text-muted-foreground underline-offset-2 hover:underline">
          Continue with the Dan and Melody demo
        </Link>
      )}
    </div>
  );
}
