import { NextResponse } from "next/server";
import { loginWithCode, safeNextPath, SESSION_COOKIE, sessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    code?: string;
    next?: string;
  } | null;
  try {
    const session = await loginWithCode(body?.email ?? "", body?.code ?? "");
    const response = NextResponse.json({ ok: true, next: safeNextPath(body?.next) });
    response.cookies.set(SESSION_COOKIE, session.token, sessionCookie());
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "That code didn't work" },
      { status: 401 },
    );
  }
}
