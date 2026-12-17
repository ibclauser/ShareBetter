import { NextResponse } from "next/server";
import {
  bearerToken,
  resolveViewer,
} from "@/lib/session";
import {
  destroySession,
  signInWithPassword,
  signUpWithPassword,
} from "@/lib/auth";

const privateJson = { "cache-control": "private, no-store" };

export async function GET() {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  return NextResponse.json({ profile: viewer.profile }, { headers: privateJson });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
    displayName?: string;
    mode?: string;
  } | null;
  const signup = body?.mode === "signup";
  try {
    const session = signup
      ? await signUpWithPassword({
          email: body?.email ?? "",
          password: body?.password ?? "",
          displayName: body?.displayName ?? "",
        })
      : await signInWithPassword(body?.email ?? "", body?.password ?? "");
    return NextResponse.json(
      { token: session.token, profile: session.profile },
      { headers: privateJson },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not sign in";
    return NextResponse.json({ error: message }, { status: signup ? 400 : 401 });
  }
}

export async function DELETE(request: Request) {
  const token = bearerToken(request.headers.get("authorization"));
  await destroySession(token);
  return NextResponse.json({ ok: true });
}
