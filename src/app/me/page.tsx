import { redirect } from "next/navigation";
import { LibraryScreen } from "@/components/receiver/views";
import { listQueue } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const viewer = await resolveViewer();
  if (!viewer.profile) redirect("/login?next=/me");
  const items = (await listQueue(viewer.profile.id)).filter((item) => item.mode === "save");
  return <LibraryScreen items={items} viewerId={viewer.profile.id} />;
}
