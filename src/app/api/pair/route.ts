import { NextResponse } from "next/server";
import { listCategories, listContacts } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export async function GET(request: Request) {
  const { profile, persona, simulated } = await resolveViewer(request);
  const contacts = await listContacts(profile.id);
  const categories = await listCategories(profile.id);
  return NextResponse.json(
    { viewer: profile, contacts, categories, persona, simulated },
    { headers: { "cache-control": "private, no-store" } },
  );
}
