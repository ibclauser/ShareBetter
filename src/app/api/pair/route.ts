import { NextResponse } from "next/server";
import { getPartner, listCategories, listContacts } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export async function GET() {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const [contacts, categories, partner] = await Promise.all([
    listContacts(viewer.profile.id),
    listCategories(viewer.profile.id),
    getPartner(viewer.profile.id),
  ]);
  return NextResponse.json(
    {
      viewer: viewer.profile,
      contacts,
      categories,
      partner,
      persona: viewer.persona,
      simulated: viewer.simulated,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
