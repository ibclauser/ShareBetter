import { notFound, redirect } from "next/navigation";
import { ItemPlayer } from "@/components/receiver/player";
import { getItem } from "@/lib/data";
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
  const item = await getItem(id, viewer.profile.id);
  if (!item) notFound();

  const returnTo =
    item.mode === "save"
      ? "/me"
      : `/from/${encodeURIComponent(item.sender_id)}/${item.source_app}`;

  return <ItemPlayer item={item} viewerId={viewer.profile.id} returnTo={returnTo} />;
}
