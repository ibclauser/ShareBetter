import { notFound, redirect } from "next/navigation";
import { SenderScreen } from "@/components/receiver/views";
import { getPartner, getProfile, listQueue } from "@/lib/data";
import { isIncomingShare } from "@/lib/share-target";
import { routeParam } from "@/lib/route-params";
import { resolveViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SenderPage({
  params,
}: {
  params: Promise<{ senderId: string }>;
}) {
  const senderId = routeParam((await params).senderId);
  const viewer = await resolveViewer();
  const profile = viewer.profile;
  if (!profile) redirect(`/login?next=${encodeURIComponent(`/from/${senderId}`)}`);
  if (senderId === profile.id) redirect("/me");

  const [queue, partner, sender] = await Promise.all([
    listQueue(profile.id),
    getPartner(profile.id),
    getProfile(senderId),
  ]);
  const items = queue.filter(
    (item) => isIncomingShare(item, profile.id) && item.sender_id === senderId,
  );
  if (!sender || (partner?.id !== senderId && items.length === 0)) notFound();

  return (
    <SenderScreen
      senderId={senderId}
      senderName={sender.display_name}
      items={items}
      viewerId={profile.id}
      app={null}
    />
  );
}
