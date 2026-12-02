import { HomeShell } from "@/components/home/home-shell";
import { bucketByApp, listInbox } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const params = await searchParams;
  const mode = params.mode === "save" ? "save" : "share";
  const { profile, persona } = await resolveViewer();
  const items = await listInbox(profile.id, { mode, status: "pending" });
  const buckets = bucketByApp(items);

  return (
    <HomeShell
      viewer={profile}
      persona={persona}
      items={items}
      buckets={buckets}
      mode={mode}
    />
  );
}
