import { NextResponse, type NextRequest } from "next/server";
import { driveGate, forgetToken, isOwner, rememberedToken } from "@/lib/drive-owner";
import { DriveLoginExpired, getDriveStatus, noDrive, type DriveStatus } from "@/lib/drive-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const gate = driveGate();
  // Strangers learn nothing about the account behind the site.
  if (!isOwner(request)) return NextResponse.json({ gate, owner: false, ...noDrive(false) });

  const status = async (token: string): Promise<DriveStatus | null> => {
    try {
      return await getDriveStatus(token);
    } catch (error) {
      if (error instanceof DriveLoginExpired) return null;
      throw error;
    }
  };
  const token = rememberedToken(request);
  const own = token ? await status(token) : null;
  const response = NextResponse.json({ gate, owner: true, ...(own ?? await status("") ?? noDrive(true)) });
  if (token && !own) forgetToken(request, response);
  return response;
}
