import { NextResponse } from "next/server";
import { forwardSavedItem } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const { id } = await params;
  try {
    const item = await forwardSavedItem(id, viewer.profile.id);
    return NextResponse.json(
      { item },
      { status: 201, headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not send that" },
      { status: 400 },
    );
  }
}
