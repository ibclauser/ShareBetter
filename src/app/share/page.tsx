import { ShareFlow } from "@/components/share/share-flow";
import { listCategories, listContacts } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export default async function SharePage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>;
}) {
  const params = await searchParams;
  const { profile } = await resolveViewer();
  const [contacts, categories] = await Promise.all([
    listContacts(profile.id),
    listCategories(profile.id),
  ]);

  return (
    <ShareFlow
      viewer={profile}
      contacts={contacts}
      categories={categories}
      initialUrl={params.url || ""}
    />
  );
}
