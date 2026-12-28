import { NextResponse, type NextRequest } from "next/server";
import { refuseStranger, rememberedToken } from "@/lib/drive-owner";
import { driveSession, ensureDriveFolder } from "@/lib/drive-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const refusal = refuseStranger(request);
  if (refusal) return refusal;
  try {
    return NextResponse.json(await ensureDriveFolder(driveSession(rememberedToken(request))));
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || "Folder Google Drive tidak dapat dibuka." },
      { status: 500 },
    );
  }
}
