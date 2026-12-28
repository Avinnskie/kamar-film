import { NextResponse, type NextRequest } from "next/server";
import { isOwner } from "@/lib/drive-owner";
import { buildAuthUrl, createOAuthState, OAUTH_STATE_COOKIE } from "@/lib/drive-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  try {
    if (!isOwner(request)) throw new Error("Masukkan kode pemilik dulu.");
    const state = createOAuthState();
    const url = buildAuthUrl(origin, state);
    const response = NextResponse.redirect(url);
    response.cookies.set(OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      maxAge: 600,
      path: "/",
    });
    return response;
  } catch (error) {
    const target = new URL("/", origin);
    target.searchParams.set("drive", "error");
    target.searchParams.set("reason", (error as Error).message);
    return NextResponse.redirect(target);
  }
}
