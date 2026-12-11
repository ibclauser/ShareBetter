import { sendNotification, setVapidDetails, WebPushError } from "web-push";
import { sql } from "@/lib/db";
import { PRIORITY_META } from "@/lib/priorities";
import type { Priority } from "@/lib/types";
import { getSourceApp } from "@/lib/source-apps";

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  icon: string;
};

export function vapidPublicKey(): string {
  return process.env.VAPID_PUBLIC_KEY?.trim() ?? "";
}

export function pushConfigured(): boolean {
  return (
    vapidPublicKey() !== "" &&
    (process.env.VAPID_PRIVATE_KEY?.trim() ?? "") !== ""
  );
}

let configured = false;

function ensureVapid() {
  if (!pushConfigured()) return false;
  if (!configured) {
    const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:hello@sharebetter.app";
    setVapidDetails(
      subject,
      vapidPublicKey(),
      process.env.VAPID_PRIVATE_KEY!.trim(),
    );
    configured = true;
  }
  return true;
}

export async function saveSubscription(
  profileId: string,
  subscription: { endpoint?: string; keys?: { p256dh?: string; auth?: string } },
) {
  const endpoint = subscription.endpoint?.trim() ?? "";
  const p256dh = subscription.keys?.p256dh?.trim() ?? "";
  const auth = subscription.keys?.auth?.trim() ?? "";
  if (!endpoint || !p256dh || !auth) {
    throw new Error("That push subscription is incomplete");
  }
  await sql(
    `insert into push_subscriptions (profile_id, endpoint, p256dh, auth)
     values ($1, $2, $3, $4)
     on conflict (endpoint) do update
       set profile_id = excluded.profile_id,
           p256dh = excluded.p256dh,
           auth = excluded.auth`,
    [profileId, endpoint, p256dh, auth],
  );
}

export async function notifyNewShare(input: {
  recipientId: string;
  senderName: string;
  sourceApp: string;
  priority: Priority;
  itemId: string;
}) {
  if (!ensureVapid()) return;
  const subs = await sql<{ endpoint: string; p256dh: string; auth: string }>(
    `select endpoint, p256dh, auth from push_subscriptions where profile_id = $1`,
    [input.recipientId],
  );
  if (subs.length === 0) return;

  const app = getSourceApp(input.sourceApp);
  const payload: PushPayload = {
    title: `${input.senderName} just sent you a`,
    body: `${app.label} · ${PRIORITY_META[input.priority].sendLabel}`,
    url: `/items/${input.itemId}`,
    icon: "/sb-logo.jpg",
  };
  const body = JSON.stringify(payload);

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          body,
          { TTL: 60 * 60 * 24 },
        );
      } catch (error) {
        const status = error instanceof WebPushError ? error.statusCode : 0;
        if (status === 404 || status === 410) {
          await sql(`delete from push_subscriptions where endpoint = $1`, [sub.endpoint]);
          return;
        }
        console.error("[ShareBetter] push failed", error);
      }
    }),
  );
}
