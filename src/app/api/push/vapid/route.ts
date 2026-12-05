import { NextResponse } from "next/server";
import { pushConfigured, vapidPublicKey } from "@/lib/push";

export async function GET() {
  return NextResponse.json({
    publicKey: pushConfigured() ? vapidPublicKey() : null,
  });
}
