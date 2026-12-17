import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountBar } from "@/components/account-bar";
import { PairPanel } from "@/components/pair-panel";
import { PersonAvatar } from "@/components/person-avatar";
import { PushPrompt } from "@/components/push-manager";
import { RichNotice } from "@/components/rich-notice";
import { SbLogo } from "@/components/sb-logo";
import { getPartner, listQueue } from "@/lib/data";
import { newestIncoming, senderRows } from "@/lib/ordering";
import { resolveViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string }>;
}) {
  const params = await searchParams;
  const viewer = await resolveViewer();
  if (!viewer.profile) redirect("/login");

  const [queue, partner] = await Promise.all([
    listQueue(viewer.profile.id),
    getPartner(viewer.profile.id),
  ]);
  const rows = senderRows(queue, viewer.profile, partner);
  const fresh = newestIncoming(queue, viewer.profile.id);

  return (
    <div className="mx-auto flex min-h-dvh w-full min-w-0 max-w-md flex-col bg-foam px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-above-bar">
      <header className="mb-5 min-w-0">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <SbLogo size={48} />
            <h1 className="truncate font-heading text-lg font-bold tracking-tight text-ink">
              ShareBetter
            </h1>
          </div>
          <div className="shrink-0">
            <AccountBar
              persona={viewer.persona}
              name={viewer.profile.display_name}
              simulated={viewer.simulated}
            />
          </div>
        </div>
        <p className="mt-1 pl-[60px] text-xs text-muted-foreground">
          share it like you love them
        </p>
      </header>

      <div className="space-y-3">
        {params.sent === "1" && (
          <p className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-ink shadow-sm">
            {partner
              ? `Sent to ${partner.display_name}. It is in their queue now.`
              : "Sent."}
          </p>
        )}
        <PushPrompt />
        {fresh && (
          <RichNotice
            senderName={fresh.sender_name || "Someone"}
            sourceApp={fresh.source_app}
            priority={fresh.priority}
            href={`/items/${fresh.id}`}
          />
        )}
        {!partner && <PairPanel />}
      </div>

      <ul className="mt-4 space-y-2">
        {rows.map((row) => (
          <li key={row.id}>
            <Link
              href={row.kind === "self" ? "/me" : `/from/${encodeURIComponent(row.id)}`}
              className="flex min-w-0 items-center gap-3 rounded-2xl bg-white px-3 py-3 shadow-sm"
            >
              <PersonAvatar name={row.display_name} self={row.kind === "self"} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-heading text-base font-semibold text-ink">
                  {row.display_name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {row.kind === "self" ? "Saved for me" : "Shared with you"}
                </span>
              </span>
              {row.pending > 0 && (
                <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-ink px-2 text-xs font-bold text-foam">
                  {row.pending}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border/70 bg-foam/95 px-4 pt-3 backdrop-blur pb-safe-bar">
        <div className="mx-auto min-w-0 max-w-md">
          <Link
            href="/share"
            className="flex h-12 items-center justify-center rounded-xl bg-sb-yellow font-heading font-bold text-ink"
          >
            Share something
          </Link>
        </div>
      </div>
    </div>
  );
}
