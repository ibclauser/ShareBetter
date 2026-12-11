import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PairPanel } from "@/components/pair-panel";
import { SbLogo } from "@/components/sb-logo";
import { getInvite, getPartner } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const viewer = await resolveViewer();
  const next = `/invite/${code}`;
  if (!viewer.profile) redirect(`/login?next=${encodeURIComponent(next)}`);

  const invite = await getInvite(code);
  if (!invite) notFound();
  const partner = await getPartner(viewer.profile.id);

  return (
    <div className="mx-auto flex min-h-dvh w-full min-w-0 max-w-md flex-col bg-foam px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-safe">
      <div className="mb-6 flex min-w-0 items-center gap-3">
        <SbLogo size={44} />
        <div className="min-w-0">
          <h1 className="font-heading text-lg font-bold text-ink">ShareBetter</h1>
          <p className="text-xs text-muted-foreground">Pair your two phones</p>
        </div>
      </div>

      {viewer.simulated ? (
        <div className="rounded-2xl bg-white p-4 text-sm shadow-sm">
          <p className="font-heading font-semibold text-ink">
            {invite.creator_name} sent this invite.
          </p>
          <p className="mt-2 text-muted-foreground">
            The Dan and Melody demo is already paired. Sign in with your own email to connect a real account.
          </p>
          <Link
            href={`/login?next=${encodeURIComponent(next)}`}
            className="mt-4 flex h-11 items-center justify-center rounded-xl bg-sb-yellow font-semibold text-ink"
          >
            Sign in
          </Link>
        </div>
      ) : partner ? (
        <p className="rounded-2xl bg-white p-4 text-sm text-ink shadow-sm">
          You&apos;re already paired with {partner.display_name}.
        </p>
      ) : (
        <PairPanel initialCode={invite.code} creatorName={invite.creator_name} />
      )}
    </div>
  );
}
