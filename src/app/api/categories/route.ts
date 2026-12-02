import { NextResponse } from "next/server";
import { addCategory, listCategories } from "@/lib/data";
import { resolveViewer } from "@/lib/session";

export async function GET(request: Request) {
  const { profile } = await resolveViewer(request);
  const categories = await listCategories(profile.id);
  return NextResponse.json(
    { categories },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const { profile } = await resolveViewer(request);
  const body = (await request.json().catch(() => null)) as {
    name?: string;
  } | null;
  try {
    const category = await addCategory(profile.id, body?.name ?? "");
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
