import { NextResponse, type NextRequest } from "next/server";
import { forgetToken, refuseStranger, rememberedToken } from "@/lib/drive-owner";
import { disconnectDrive } from "@/lib/drive-server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const refusal = refuseStranger(request);
  if (refusal) return refusal;
  await disconnectDrive(rememberedToken(request));
  const response = NextResponse.json({ ok: true });
  forgetToken(request, response);
  return response;
}
