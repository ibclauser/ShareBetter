"use client";

import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }
  return output;
}

async function publicKey() {
  const response = await fetch("/api/push/vapid");
  if (!response.ok) return "";
  const data = (await response.json()) as { publicKey?: string | null };
  return data.publicKey || "";
}

async function registerWorker() {
  if (!("serviceWorker" in navigator)) return null;
  return navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
}

async function subscribeIfGranted(key: string) {
  if (!key || !("PushManager" in window) || Notification.permission !== "granted") return;
  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key),
    }));
  await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(subscription),
  });
}

export function PushRegistrar() {
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const key = await publicKey();
      if (cancelled || !key) return;
      await registerWorker();
      await subscribeIfGranted(key);
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}

export function PushPrompt() {
  const [mode, setMode] = useState<"hidden" | "install" | "enable" | "on">("hidden");
  const [key, setKey] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const vapid = await publicKey();
      if (cancelled || !vapid || !("Notification" in window) || !("serviceWorker" in navigator)) {
        return;
      }
      setKey(vapid);
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        ("standalone" in navigator &&
          Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
      if (Notification.permission === "granted") {
        await registerWorker();
        await subscribeIfGranted(vapid);
        if (!cancelled) setMode("on");
        return;
      }
      if (Notification.permission === "denied") return;
      if (!cancelled) setMode(ios && !standalone ? "install" : "enable");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (mode === "hidden" || mode === "on") return null;

  return (
    <section className="rounded-2xl bg-white px-4 py-3 text-sm shadow-sm">
      <p className="font-heading font-semibold text-ink">Notifications</p>
      {mode === "install" ? (
        <p className="mt-1 text-muted-foreground">
          On iPhone, add ShareBetter to your Home Screen, then open it from that icon.
          Apple only delivers web notifications to the installed app, on iOS 16.4 or later.
        </p>
      ) : (
        <>
          <p className="mt-1 text-muted-foreground">
            Get a note when a share arrives. The colored circles show up inside the app.
          </p>
          <button
            type="button"
            disabled={pending}
            className="mt-3 h-10 rounded-xl bg-ink px-4 font-semibold text-foam disabled:opacity-50"
            onClick={async () => {
              setPending(true);
              const permission = await Notification.requestPermission();
              if (permission === "granted") {
                await registerWorker();
                await subscribeIfGranted(key);
                setMode("on");
              }
              setPending(false);
            }}
          >
            Turn on notifications
          </button>
        </>
      )}
    </section>
  );
}
