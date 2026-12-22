import { NextResponse } from "next/server";
import { getDriveStatus } from "@/lib/drive-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await getDriveStatus();
  return NextResponse.json(status);
}
