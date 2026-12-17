import { redirect } from "next/navigation";
import { LibraryScreen } from "@/components/receiver/views";
import { getPartner, listQueue } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const params = await searchParams;
  const viewer = await resolveViewer();
  if (!viewer.profile) redirect("/login?next=/me");
  const [queue, partner] = await Promise.all([
    listQueue(viewer.profile.id),
    getPartner(viewer.profile.id),
  ]);
  const items = queue.filter((item) => item.mode === "save");
  return (
    <LibraryScreen
      items={items}
      viewerId={viewer.profile.id}
      partnerName={partner?.display_name ?? null}
      justSaved={params.saved === "1"}
    />
  );
}
