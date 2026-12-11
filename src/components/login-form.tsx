"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { SbLogo } from "@/components/sb-logo";

type Mode = "signin" | "signup" | "code";

export function LoginForm({
  nextPath,
  initialError = "",
  demo = false,
  emailCodes = false,
}: {
  nextPath: string;
  initialError?: string;
  demo?: boolean;
  emailCodes?: boolean;
}) {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password, next: nextPath }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not sign in");
      return;
    }
    window.location.assign(data.next || "/");
  }

  async function signUp(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Those passwords don't match");
      return;
    }
    setPending(true);
    const response = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password, displayName, next: nextPath }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not create that account");
      return;
    }
    window.location.assign(data.next || "/");
  }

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
    setCodeSent(true);
    setMode("code");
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
    <div className="mx-auto flex min-h-dvh w-full min-w-0 max-w-md flex-col bg-foam px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-safe">
      <div className="mb-8 flex min-w-0 items-center gap-3">
        <SbLogo size={56} />
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold text-ink">ShareBetter</h1>
          <p className="text-sm text-muted-foreground">share it like you love them</p>
        </div>
      </div>

      {mode === "signin" && (
        <form onSubmit={signIn} className="min-w-0 space-y-4">
          <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
          <Field
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="h-12 w-full rounded-xl bg-sb-yellow font-heading text-base font-bold text-ink disabled:opacity-50"
          >
            {pending ? "Signing in…" : "Sign in"}
          </button>
          <button
            type="button"
            className="w-full text-sm font-medium text-ink"
            onClick={() => {
              setMode("signup");
              setError("");
            }}
          >
            Create an account
          </button>
          {emailCodes && (
            <button
              type="button"
              className="w-full text-sm text-muted-foreground"
              onClick={() => {
                setMode("code");
                setError("");
              }}
            >
              Email me a code instead
            </button>
          )}
        </form>
      )}

      {mode === "signup" && (
        <form onSubmit={signUp} className="min-w-0 space-y-4">
          <Field label="Your name" value={displayName} onChange={setDisplayName} autoComplete="name" />
          <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
          <Field
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
          />
          <Field
            label="Confirm password"
            type="password"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
          />
          <p className="text-xs text-muted-foreground">At least 8 characters.</p>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="h-12 w-full rounded-xl bg-sb-yellow font-heading text-base font-bold text-ink disabled:opacity-50"
          >
            {pending ? "Creating…" : "Create account"}
          </button>
          <button
            type="button"
            className="w-full text-sm text-muted-foreground"
            onClick={() => {
              setMode("signin");
              setError("");
            }}
          >
            I already have an account
          </button>
        </form>
      )}

      {mode === "code" && emailCodes && !codeSent && (
        <form onSubmit={requestCode} className="min-w-0 space-y-4">
          <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
          <Field label="Your name" value={displayName} onChange={setDisplayName} autoComplete="name" />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="h-12 w-full rounded-xl bg-ink font-heading text-base font-bold text-foam disabled:opacity-50"
          >
            {pending ? "Sending…" : "Email me a code"}
          </button>
          <button
            type="button"
            className="w-full text-sm text-muted-foreground"
            onClick={() => {
              setMode("signin");
              setError("");
            }}
          >
            Sign in with a password
          </button>
        </form>
      )}

      {mode === "code" && emailCodes && codeSent && (
        <form onSubmit={verify} className="min-w-0 space-y-4">
          <p className="text-sm text-muted-foreground">
            Enter the code we sent to {email}, or open the link in that email.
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
              required
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              className="h-12 w-full min-w-0 max-w-full rounded-xl border border-border bg-white px-3 text-center font-heading text-2xl tracking-[0.4em] outline-none"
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

function Field({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      <input
        type={type}
        required
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full min-w-0 max-w-full rounded-xl border border-border bg-white px-3 text-base outline-none"
      />
    </label>
  );
}
