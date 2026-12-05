import { NextResponse } from "next/server";
import { DEMO_PROFILES, type DemoPersona } from "@/lib/data";
import { PERSONA_COOKIE, demoEnabled, resolveViewer } from "@/lib/session";

export async function POST(request: Request) {
  if (!demoEnabled()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const viewer = await resolveViewer();
  if (viewer.profile && !viewer.simulated) {
    return NextResponse.json(
      { error: "Sign out before using the demo switcher" },
      { status: 409 },
    );
  }
  const body = (await request.json().catch(() => null)) as { persona?: string } | null;
  const persona = body?.persona as DemoPersona | undefined;
  if (!persona || !(persona in DEMO_PROFILES)) {
    return NextResponse.json({ error: "Invalid persona" }, { status: 400 });
  }
  const response = NextResponse.json({ ok: true, persona });
  response.cookies.set(PERSONA_COOKIE, persona, {
    path: "/",
    sameSite: "lax",
    httpOnly: false,
  });
  return response;
}
