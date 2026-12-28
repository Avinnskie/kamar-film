import { NextResponse, type NextRequest } from "next/server";
import { driveGate, lock, passcodeMatches, tooManyAttempts, unlock } from "@/lib/drive-owner";
import { delay } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (driveGate() !== "passcode") {
    return NextResponse.json({ error: "Kode pemilik belum diatur di server." }, { status: 409 });
  }
  if (tooManyAttempts(request)) {
    return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi 10 menit lagi." }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { passcode?: unknown } | null;
  if (typeof body?.passcode !== "string" || !passcodeMatches(body.passcode.trim())) {
    await delay(600);
    return NextResponse.json({ error: "Kode salah." }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  unlock(request, response);
  return response;
}

/** Locks this browser again. The Google login on other devices is untouched. */
export async function DELETE(request: NextRequest) {
  const response = NextResponse.json({ ok: true });
  lock(request, response);
  return response;
}
