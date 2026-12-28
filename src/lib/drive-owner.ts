import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getConfigValue } from "./drive-server";

/*
 * The site is public but the Google Drive behind it belongs to one person.
 * Every Drive route goes through this file: the owner unlocks a browser once
 * with DRIVE_PASSCODE, everyone else is refused.
 */

const OWNER_COOKIE = "disca_owner";
const TOKEN_COOKIE = "disca_drive_token";
const MAX_AGE = 180 * 24 * 60 * 60;
export const MIN_PASSCODE = 10;

/** open: local development · passcode: protected · closed: public without a passcode, so Drive stays off. */
export type DriveGate = "open" | "passcode" | "closed";

function passcode() {
  const value = getConfigValue("DRIVE_PASSCODE");
  return value.length >= MIN_PASSCODE ? value : "";
}

export function driveGate(): DriveGate {
  if (passcode()) return "passcode";
  return process.env.NODE_ENV === "production" ? "closed" : "open";
}

/** Changing the passcode or the client secret invalidates every unlocked browser. */
function key(purpose: "owner" | "token") {
  const secret = `${passcode()}\0${getConfigValue("GOOGLE_CLIENT_SECRET")}`;
  return Buffer.from(crypto.hkdfSync("sha256", secret, "disca-film", purpose, 32));
}

const same = (a: string, b: string) => {
  const digest = (value: string) => crypto.createHash("sha256").update(value).digest();
  return crypto.timingSafeEqual(digest(a), digest(b));
};

const sign = (expiry: string) => crypto.createHmac("sha256", key("owner")).update(expiry).digest("base64url");

export function isOwner(request: NextRequest) {
  const gate = driveGate();
  if (gate !== "passcode") return gate === "open";
  const [expiry = "", signature = ""] = (request.cookies.get(OWNER_COOKIE)?.value ?? "").split(".");
  return Number(expiry) > Date.now() && same(signature, sign(expiry));
}

/** Returns the refusal to send, or null when the request comes from the owner. */
export function refuseStranger(request: NextRequest) {
  return isOwner(request) ? null : NextResponse.json({ error: "Google Drive hanya untuk pemilik situs." }, { status: 401 });
}

const cookieOptions = (request: NextRequest) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: request.nextUrl.protocol === "https:",
  path: "/api/drive",
});

/* ---------- unlocking ---------- */

const WINDOW_MS = 10 * 60 * 1000;
const attempts = new Map<string, { count: number; until: number }>();

/** Slows guessing down. Kept per server instance, so the passcode itself must be long. */
export function tooManyAttempts(request: NextRequest) {
  const now = Date.now();
  for (const [address, entry] of attempts) if (entry.until < now) attempts.delete(address);
  const address = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const entry = attempts.get(address) ?? { count: 0, until: now + WINDOW_MS };
  entry.count++;
  attempts.set(address, entry);
  return entry.count > 6;
}

export const passcodeMatches = (value: string) => driveGate() === "passcode" && same(value, passcode());

export function unlock(request: NextRequest, response: NextResponse) {
  const expiry = String(Date.now() + MAX_AGE * 1000);
  response.cookies.set(OWNER_COOKIE, `${expiry}.${sign(expiry)}`, { ...cookieOptions(request), maxAge: MAX_AGE });
}

export function lock(request: NextRequest, response: NextResponse) {
  response.cookies.set(OWNER_COOKIE, "", { ...cookieOptions(request), maxAge: 0 });
  forgetToken(request, response);
}

/* ---------- Google session ---------- */

/*
 * Hosts such as Vercel have a read-only disk, so a login made there cannot be
 * written to .env.local. It is kept, encrypted, in the owner's own browser.
 */

export function rememberToken(request: NextRequest, response: NextResponse, refreshToken: string) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key("token"), iv);
  const body = Buffer.concat([cipher.update(refreshToken, "utf8"), cipher.final()]);
  const sealed = Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
  response.cookies.set(TOKEN_COOKIE, sealed, { ...cookieOptions(request), maxAge: MAX_AGE });
}

export function forgetToken(request: NextRequest, response: NextResponse) {
  response.cookies.set(TOKEN_COOKIE, "", { ...cookieOptions(request), maxAge: 0 });
}

export function rememberedToken(request: NextRequest) {
  try {
    const sealed = Buffer.from(request.cookies.get(TOKEN_COOKIE)?.value ?? "", "base64url");
    if (sealed.length < 29) return "";
    const decipher = crypto.createDecipheriv("aes-256-gcm", key("token"), sealed.subarray(0, 12));
    decipher.setAuthTag(sealed.subarray(12, 28));
    return Buffer.concat([decipher.update(sealed.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}
