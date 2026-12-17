import { NextResponse } from "next/server";
import { createItem, listInbox } from "@/lib/data";
import { isPriority } from "@/lib/priorities";
import { resolveViewer } from "@/lib/session";
import type { Priority } from "@/lib/types";

export async function GET(request: Request) {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const url = new URL(request.url);
  const mode = (url.searchParams.get("mode") || "share") as "share" | "save" | "all";
  const status = (url.searchParams.get("status") || "pending") as "pending" | "done" | "all";
  const items = await listInbox(viewer.profile.id, { mode, status });
  return NextResponse.json(
    { items, viewer: viewer.profile },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as {
    url?: string;
    title?: string;
    recipientId?: string | null;
    categoryId?: string | null;
    priority?: Priority;
    mode?: "share" | "save";
    sourceApp?: string;
    note?: string;
  } | null;

  if (!body?.url?.trim() || !isPriority(body?.priority)) {
    return NextResponse.json(
      { error: "A link and a priority are required" },
      { status: 400 },
    );
  }

  const mode = body.mode === "save" ? "save" : "share";
  try {
    const item = await createItem({
      senderId: viewer.profile.id,
      recipientId: mode === "save" ? viewer.profile.id : (body.recipientId ?? null),
      url: body.url.trim(),
      title: body.title,
      categoryId: body.categoryId ?? null,
      priority: body.priority,
      mode,
      sourceApp: body.sourceApp,
      note: typeof body.note === "string" ? body.note : "",
    });
    return NextResponse.json(
      { item },
      { status: 201, headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create" },
      { status: 400 },
    );
  }
}
