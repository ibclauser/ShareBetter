import { NextResponse } from "next/server";
import { saveSubscription } from "@/lib/push";
import { resolveViewer } from "@/lib/session";

export async function POST(request: Request) {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  } | null;
  try {
    await saveSubscription(viewer.profile.id, body ?? {});
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save that subscription" },
      { status: 400 },
    );
  }
}
