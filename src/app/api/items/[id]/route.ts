import { NextResponse } from "next/server";
import { getItem, markItemDone } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const { id } = await params;
  const item = await getItem(id, viewer.profile.id);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(
    { item },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function PATCH(request: Request, { params }: Params) {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  if (body?.status !== "done") {
    return NextResponse.json({ error: "Unsupported update" }, { status: 400 });
  }
  const item = await markItemDone(id, viewer.profile.id);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(
    { item },
    { headers: { "cache-control": "private, no-store" } },
  );
}
