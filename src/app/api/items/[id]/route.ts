import { NextResponse } from "next/server";
import { getItem, markItemDone } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const { profile } = await resolveViewer(request);
  const { id } = await params;
  const item = await getItem(id, profile.id);
  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(
    { item },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function PATCH(request: Request, { params }: Params) {
  const { profile } = await resolveViewer(request);
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as {
    status?: string;
  } | null;
  if (body?.status !== "done") {
    return NextResponse.json({ error: "Unsupported update" }, { status: 400 });
  }
  const item = await markItemDone(id, profile.id);
  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(
    { item },
    { headers: { "cache-control": "private, no-store" } },
  );
}
