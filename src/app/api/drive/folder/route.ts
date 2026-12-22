import { NextResponse } from "next/server";
import { ensureDriveFolder } from "@/lib/drive-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const folder = await ensureDriveFolder();
    return NextResponse.json(folder);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || "Folder Google Drive tidak dapat dibuka." },
      { status: 500 },
    );
  }
}
