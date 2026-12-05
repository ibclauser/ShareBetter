import { NextResponse } from "next/server";
import { requestLogin, safeNextPath, appOrigin } from "@/lib/auth";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    displayName?: string;
    next?: string;
  } | null;
  try {
    const result = await requestLogin({
      email: body?.email ?? "",
      displayName: body?.displayName ?? "",
      origin: appOrigin(request),
      nextPath: safeNextPath(body?.next),
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not send a code" },
      { status: 400 },
    );
  }
}
