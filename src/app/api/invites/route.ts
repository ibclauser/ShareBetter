import { NextResponse } from "next/server";
import { createInvite } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export async function POST() {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  try {
    const code = await createInvite(viewer.profile.id);
    return NextResponse.json(
      { code },
      { status: 201, headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not create an invite" },
      { status: 400 },
    );
  }
}
