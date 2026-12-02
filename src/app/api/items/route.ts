import { NextResponse } from "next/server";
import { createItem, listInbox } from "@/lib/data";
import { resolveViewer } from "@/lib/session";
import type { Priority } from "@/lib/types";

export async function GET(request: Request) {
  const { profile } = await resolveViewer(request);
  const url = new URL(request.url);
  const mode = (url.searchParams.get("mode") || "share") as
    | "share"
    | "save"
    | "all";
  const status = (url.searchParams.get("status") || "pending") as
    | "pending"
    | "done"
    | "all";
  const items = await listInbox(profile.id, { mode, status });
  return NextResponse.json(
    { items, viewer: profile },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const { profile } = await resolveViewer(request);
  const body = (await request.json().catch(() => null)) as {
    url?: string;
    title?: string;
    recipientId?: string | null;
    categoryId?: string | null;
    priority?: Priority;
    mode?: "share" | "save";
    sourceApp?: string;
  } | null;

  if (!body?.url?.trim() || !body.priority) {
    return NextResponse.json(
      { error: "url and priority are required" },
      { status: 400 },
    );
  }

  const mode = body.mode === "save" ? "save" : "share";
  try {
    const item = await createItem({
      senderId: profile.id,
      recipientId: mode === "save" ? profile.id : body.recipientId ?? null,
      url: body.url.trim(),
      title: body.title,
      categoryId: body.categoryId ?? null,
      priority: body.priority,
      mode,
      sourceApp: body.sourceApp,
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
