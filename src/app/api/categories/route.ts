import { NextResponse } from "next/server";
import { addCategory, listCategories } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export async function GET() {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const categories = await listCategories(viewer.profile.id);
  return NextResponse.json(
    { categories },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const viewer = await resolveViewer();
  if (!viewer.profile) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { name?: string } | null;
  try {
    const category = await addCategory(viewer.profile.id, body?.name ?? "");
    return NextResponse.json(
      { category },
      { status: 201, headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed" },
      { status: 400 },
    );
  }
}
