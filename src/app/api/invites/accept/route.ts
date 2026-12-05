import { NextResponse } from "next/server";
import { acceptInvite } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export async function POST(request: Request) {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { code?: string } | null;
  try {
    const pairId = await acceptInvite(viewer.profile.id, body?.code ?? "");
    return NextResponse.json({ ok: true, pairId });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not accept that invite" },
      { status: 400 },
    );
  }
}
