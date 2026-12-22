import { NextResponse, type NextRequest } from "next/server";
import { consumeOAuthState, exchangeCodeForTokens, OAUTH_STATE_COOKIE } from "@/lib/drive-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const target = new URL("/", origin);
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const oauthError = request.nextUrl.searchParams.get("error");
  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;

  const finish = (status: "connected" | "error", reason?: string) => {
    target.searchParams.set("drive", status);
    if (reason) target.searchParams.set("reason", reason);
    const response = NextResponse.redirect(target);
    response.cookies.delete(OAUTH_STATE_COOKIE);
    return response;
  };

  if (oauthError) {
    return finish("error", oauthError === "access_denied" ? "Izin Google Drive dibatalkan." : oauthError);
  }
  if (!code || !consumeOAuthState(state, expectedState)) {
    return finish("error", "Sesi verifikasi OAuth tidak valid. Silakan coba lagi.");
  }

  try {
    await exchangeCodeForTokens(code, origin);
    return finish("connected");
  } catch (error) {
    return finish("error", (error as Error).message || "Gagal menghubungkan Google Drive.");
  }
}
