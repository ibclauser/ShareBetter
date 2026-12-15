import { notFound, redirect } from "next/navigation";
import { SenderScreen } from "@/components/receiver/views";
import { getProfile, listQueue } from "@/lib/data";
import { isIncomingShare } from "@/lib/share-target";
import { routeParam } from "@/lib/route-params";
import { resolveViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SenderAppPage({
  params,
}: {
  params: Promise<{ senderId: string; app: string }>;
}) {
  const raw = await params;
  const senderId = routeParam(raw.senderId);
  const sourceApp = routeParam(raw.app);
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    redirect(`/login?next=${encodeURIComponent(`/from/${senderId}/${sourceApp}`)}`);
  }
  const [queue, sender] = await Promise.all([
    listQueue(viewer.profile.id),
    getProfile(senderId),
  ]);
  const items = queue.filter(
    (item) => isIncomingShare(item, viewer.profile.id) && item.sender_id === senderId,
  );
  if (!sender || items.length === 0) notFound();

  return (
    <SenderScreen
      senderId={senderId}
      senderName={sender.display_name}
      items={items}
      viewerId={viewer.profile.id}
      app={sourceApp}
    />
  );
}
