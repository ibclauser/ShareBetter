import { redirect } from "next/navigation";
import { ShareFlow } from "@/components/share/share-flow";
import { ensureStarterCategories, getPartner } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SharePage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>;
}) {
  const params = await searchParams;
  const viewer = await resolveViewer();
  const url = params.url || "";
  if (!viewer.profile) {
    const next = url ? `/share?url=${encodeURIComponent(url)}` : "/share";
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  const [partner, categories] = await Promise.all([
    getPartner(viewer.profile.id),
    ensureStarterCategories(viewer.profile.id),
  ]);

  return (
    <ShareFlow
      viewer={viewer.profile}
      partner={partner}
      categories={categories}
      initialUrl={url}
    />
  );
}
