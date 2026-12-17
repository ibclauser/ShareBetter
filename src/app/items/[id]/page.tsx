import { notFound, redirect } from "next/navigation";
import { ItemPlayer } from "@/components/receiver/player";
import { getItem, getPartner } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const viewer = await resolveViewer();
  if (!viewer.profile) redirect(`/login?next=${encodeURIComponent(`/items/${id}`)}`);
  const [item, partner] = await Promise.all([
    getItem(id, viewer.profile.id),
    getPartner(viewer.profile.id),
  ]);
  if (!item) notFound();

  const returnTo =
    item.mode === "save"
      ? "/me"
      : `/from/${encodeURIComponent(item.sender_id)}/${item.source_app}`;
  const ownSave = item.mode === "save" && item.sender_id === viewer.profile.id;

  return (
    <ItemPlayer
      item={item}
      viewerId={viewer.profile.id}
      returnTo={returnTo}
      partnerName={ownSave ? (partner?.display_name ?? null) : null}
    />
  );
}
