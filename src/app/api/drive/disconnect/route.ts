import { NextResponse } from "next/server";
import { disconnectDrive } from "@/lib/drive-server";

export const dynamic = "force-dynamic";

export async function POST() {
  await disconnectDrive();
  return NextResponse.json({ ok: true });
}
