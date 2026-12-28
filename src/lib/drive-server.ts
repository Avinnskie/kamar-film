import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { brand, FORMER_FOLDER_NAME, STORAGE_ID } from "@/data/brand";

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const OAUTH_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
const OAUTH_REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const DRIVE_API = "https://www.googleapis.com/drive/v3";
const DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3/files";
const FOLDER_QUERY = [
  "trashed = false",
  "mimeType = 'application/vnd.google-apps.folder'",
  `appProperties has { key='app' and value='${STORAGE_ID}' }`,
].join(" and ");

const ENV_LOCAL_PATH = path.join(process.cwd(), ".env.local");
export const OAUTH_STATE_COOKIE = "disca_drive_oauth_state";

interface TokenCache {
  accessToken: string;
  expiry: number;
}

interface DriveAccount {
  email: string;
  displayName: string;
}

/** One Google login and what has been learned about it, cached per server instance. */
export interface DriveSession {
  refreshToken: string;
  accessCache: TokenCache | null;
  folderId: string | null;
  account: DriveAccount | null;
}

interface DriveRuntimeState {
  refreshTokenOverride: string | null;
  disconnected: boolean;
  sessions: Map<string, DriveSession>;
  pendingStates: Map<string, number>;
}

/** Google no longer accepts this login; the owner has to connect again. */
export class DriveLoginExpired extends Error {
  constructor() {
    super("Sesi Google Drive dicabut atau kedaluwarsa. Hubungkan ulang Drive.");
  }
}

const globalForDrive = globalThis as typeof globalThis & { __discaDrive?: DriveRuntimeState };
const runtime: DriveRuntimeState = (globalForDrive.__discaDrive ??= {
  refreshTokenOverride: null,
  disconnected: false,
  sessions: new Map<string, DriveSession>(),
  pendingStates: new Map<string, number>(),
});
runtime.pendingStates ??= new Map<string, number>();
runtime.sessions ??= new Map<string, DriveSession>();

function readEnvLocal(): Record<string, string> {
  try {
    if (!fs.existsSync(ENV_LOCAL_PATH)) return {};
    const content = fs.readFileSync(ENV_LOCAL_PATH, "utf8");
    const entries: Record<string, string> = {};
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      let value = line.slice(eq + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      entries[key] = value;
    }
    return entries;
  } catch {
    return {};
  }
}

export function getConfigValue(key: string): string {
  const fromFile = readEnvLocal()[key];
  if (fromFile !== undefined && fromFile !== "") return fromFile;
  return (process.env[key] || "").trim();
}

function upsertEnvLocal(updates: Record<string, string | null>) {
  try {
    const existing = fs.existsSync(ENV_LOCAL_PATH) ? fs.readFileSync(ENV_LOCAL_PATH, "utf8") : "";
    const lines = existing ? existing.split(/\r?\n/) : [];
    const remaining = new Map(Object.entries(updates));
    const nextLines: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      const eq = trimmed.indexOf("=");
      if (trimmed && !trimmed.startsWith("#") && eq > 0) {
        const key = trimmed.slice(0, eq).trim();
        if (remaining.has(key)) {
          const val = remaining.get(key);
          remaining.delete(key);
          if (val !== null) nextLines.push(`${key}=${val}`);
          continue;
        }
      }
      nextLines.push(line);
    }

    for (const [key, val] of remaining.entries()) {
      if (val !== null) nextLines.push(`${key}=${val}`);
    }

    const output = `${nextLines.filter((line, idx, arr) => !(idx === arr.length - 1 && line === "")).join("\n")}\n`;
    fs.writeFileSync(ENV_LOCAL_PATH, output, { encoding: "utf8", mode: 0o600 });
  } catch {
    // Read-only filesystem (e.g. serverless production); in-memory state still works.
  }
}

export function getCredentials() {
  const clientId = getConfigValue("GOOGLE_CLIENT_ID");
  const clientSecret = getConfigValue("GOOGLE_CLIENT_SECRET");
  const refreshToken = runtime.disconnected
    ? ""
    : runtime.refreshTokenOverride || getConfigValue("GOOGLE_REFRESH_TOKEN");
  const pinnedFolderId = getConfigValue("GOOGLE_DRIVE_FOLDER_ID");
  return {
    clientId,
    clientSecret,
    refreshToken,
    pinnedFolderId,
    configured: Boolean(clientId && clientSecret),
    connected: Boolean(clientId && clientSecret && refreshToken),
  };
}

/** Session for a login: the one kept in the owner's browser if given, otherwise the server's own. */
export function driveSession(browserToken = ""): DriveSession {
  const refreshToken = browserToken || getCredentials().refreshToken;
  if (!refreshToken) throw new Error("Google Drive belum terhubung.");
  let session = runtime.sessions.get(refreshToken);
  if (!session) {
    session = { refreshToken, accessCache: null, folderId: null, account: null };
    runtime.sessions.set(refreshToken, session);
  }
  return session;
}

export function createOAuthState() {
  const state = crypto.randomBytes(24).toString("hex");
  const now = Date.now();
  for (const [key, exp] of runtime.pendingStates.entries()) {
    if (exp <= now) runtime.pendingStates.delete(key);
  }
  runtime.pendingStates.set(state, now + 10 * 60 * 1000);
  return state;
}

export function consumeOAuthState(state: string | null, cookieState: string | undefined) {
  if (!state) return false;
  const now = Date.now();
  const expiry = runtime.pendingStates.get(state);
  if (expiry && expiry > now) {
    runtime.pendingStates.delete(state);
    return true;
  }
  return Boolean(cookieState && cookieState === state);
}

export function buildRedirectUri(origin: string) {
  return `${origin.replace(/\/$/, "")}/api/drive/callback`;
}

export function buildAuthUrl(origin: string, state: string) {
  const { clientId, configured } = getCredentials();
  if (!configured) {
    throw new Error("GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET belum diatur di .env.local.");
  }
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: buildRedirectUri(origin),
    response_type: "code",
    scope: DRIVE_SCOPE,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${OAUTH_AUTH_URL}?${params.toString()}`;
}

/** Finishes the login and returns the refresh token. */
export async function exchangeCodeForTokens(code: string, origin: string): Promise<string> {
  const { clientId, clientSecret } = getCredentials();
  if (!clientId || !clientSecret) {
    throw new Error("Kredensial Google Cloud belum diatur di .env.local.");
  }

  const response = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: buildRedirectUri(origin),
      grant_type: "authorization_code",
    }),
    signal: AbortSignal.timeout(20_000),
  });

  const payload = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };

  if (!response.ok || !payload.access_token) {
    throw new Error(payload.error_description || payload.error || "Gagal menukar kode OAuth Google.");
  }

  const refreshToken = payload.refresh_token || getCredentials().refreshToken;
  if (!refreshToken) {
    throw new Error("Google tidak mengembalikan refresh token. Coba hubungkan ulang.");
  }

  runtime.disconnected = false;
  runtime.refreshTokenOverride = refreshToken;
  driveSession(refreshToken).accessCache = {
    accessToken: payload.access_token,
    expiry: Date.now() + Math.max(60, Number(payload.expires_in || 3600) - 60) * 1000,
  };

  upsertEnvLocal({ GOOGLE_REFRESH_TOKEN: refreshToken });
  return refreshToken;
}

async function getAccessToken(session: DriveSession, forceRefresh = false): Promise<string> {
  if (!forceRefresh && session.accessCache && session.accessCache.expiry > Date.now()) {
    return session.accessCache.accessToken;
  }

  const { clientId, clientSecret, refreshToken: serverToken } = getCredentials();
  const { refreshToken } = session;
  if (!clientId || !clientSecret) {
    throw new Error("Google Drive belum terhubung.");
  }

  const response = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(20_000),
  });

  const payload = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };

  if (!response.ok || !payload.access_token) {
    if (payload.error === "invalid_grant") {
      runtime.sessions.delete(refreshToken);
      if (refreshToken === serverToken) dropServerToken();
      throw new DriveLoginExpired();
    }
    throw new Error(payload.error_description || "Gagal menyegarkan token Google Drive.");
  }

  session.accessCache = {
    accessToken: payload.access_token,
    expiry: Date.now() + Math.max(60, Number(payload.expires_in || 3600) - 60) * 1000,
  };
  return payload.access_token;
}

function dropServerToken() {
  runtime.refreshTokenOverride = null;
  runtime.disconnected = true;
  upsertEnvLocal({ GOOGLE_REFRESH_TOKEN: null });
}

async function driveFetch(session: DriveSession, url: string, init: RequestInit = {}, retried = false): Promise<Response> {
  const token = await getAccessToken(session, retried);
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers as Record<string, string>),
      Authorization: `Bearer ${token}`,
    },
    signal: AbortSignal.timeout(90_000),
  });

  if (response.status === 401 && !retried) {
    session.accessCache = null;
    return driveFetch(session, url, init, true);
  }
  return response;
}

async function fetchAccountInfo(session: DriveSession): Promise<DriveAccount | null> {
  if (session.account) return session.account;

  const response = await driveFetch(session, `${DRIVE_API}/about?fields=user(displayName,emailAddress)`);
  if (!response.ok) return null;
  const data = (await response.json()) as { user?: { displayName?: string; emailAddress?: string } };
  if (!data.user?.emailAddress) return null;
  session.account = {
    email: data.user.emailAddress,
    displayName: data.user.displayName || data.user.emailAddress,
  };
  return session.account;
}

/** Cosmetic only: uploads keep working if it fails, and links do not change. */
async function renameFolder(session: DriveSession, id: string) {
  await driveFetch(session, `${DRIVE_API}/files/${encodeURIComponent(id)}?fields=id`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: brand.name }),
  }).catch(() => undefined);
}

export async function ensureDriveFolder(session: DriveSession): Promise<{ id: string; url: string }> {
  const { pinnedFolderId } = getCredentials();
  if (pinnedFolderId) {
    return {
      id: pinnedFolderId,
      url: `https://drive.google.com/drive/folders/${encodeURIComponent(pinnedFolderId)}`,
    };
  }
  if (session.folderId) {
    return {
      id: session.folderId,
      url: `https://drive.google.com/drive/folders/${encodeURIComponent(session.folderId)}`,
    };
  }

  const params = new URLSearchParams({
    q: FOLDER_QUERY,
    fields: "files(id,name)",
    orderBy: "createdTime",
    pageSize: "1",
  });
  const searchRes = await driveFetch(session, `${DRIVE_API}/files?${params.toString()}`);
  if (!searchRes.ok) {
    throw new Error(`Gagal memeriksa folder Google Drive (${searchRes.status}).`);
  }
  const searchData = (await searchRes.json()) as { files?: { id: string; name?: string }[] };
  const found = searchData.files?.[0];
  if (found?.id) {
    session.folderId = found.id;
    // Folders made before the rename follow the new name; one the user renamed is left alone.
    if (found.name === FORMER_FOLDER_NAME) await renameFolder(session, found.id);
    return {
      id: session.folderId,
      url: `https://drive.google.com/drive/folders/${encodeURIComponent(session.folderId)}`,
    };
  }

  const createRes = await driveFetch(session, `${DRIVE_API}/files?fields=id`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: brand.name,
      mimeType: "application/vnd.google-apps.folder",
      appProperties: { app: STORAGE_ID },
    }),
  });
  if (!createRes.ok) {
    throw new Error(`Gagal membuat folder ${brand.name} (${createRes.status}).`);
  }
  const created = (await createRes.json()) as { id?: string };
  if (!created.id) throw new Error("Google Drive belum mengembalikan ID folder.");
  session.folderId = created.id;
  return {
    id: session.folderId,
    url: `https://drive.google.com/drive/folders/${encodeURIComponent(session.folderId)}`,
  };
}

export async function uploadFileToDrive(session: DriveSession, file: File): Promise<{ id: string; name: string; webViewLink: string }> {
  const folder = await ensureDriveFolder(session);
  const mimeType = file.type || "application/octet-stream";
  const bytes = Buffer.from(await file.arrayBuffer());
  const fields = "id,name,webViewLink";

  const initRes = await driveFetch(session, `${DRIVE_UPLOAD_API}?uploadType=resumable&fields=${fields}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": mimeType,
      "X-Upload-Content-Length": String(bytes.byteLength),
    },
    body: JSON.stringify({
      name: file.name || `${brand.slug}-${Date.now()}.jpg`,
      mimeType,
      parents: [folder.id],
    }),
  });

  if (!initRes.ok) {
    throw new Error(`Gagal memulai unggahan ke Drive (${initRes.status}).`);
  }

  const location = initRes.headers.get("Location");
  if (!location || new URL(location).origin !== new URL(DRIVE_UPLOAD_API).origin) {
    throw new Error("Sesi unggah Google Drive tidak tersedia.");
  }

  const putRes = await driveFetch(session, location, {
    method: "PUT",
    headers: { "Content-Type": mimeType },
    body: bytes,
  });

  if (!putRes.ok) {
    throw new Error(`Unggahan file ke Google Drive gagal (${putRes.status}).`);
  }

  const uploaded = (await putRes.json()) as { id?: string; name?: string; webViewLink?: string };
  if (!uploaded.id) throw new Error("Google Drive belum mengonfirmasi file.");

  const safeLink =
    uploaded.webViewLink && new URL(uploaded.webViewLink).origin === "https://drive.google.com"
      ? uploaded.webViewLink
      : `https://drive.google.com/open?id=${encodeURIComponent(uploaded.id)}`;

  return {
    id: uploaded.id,
    name: uploaded.name || file.name,
    webViewLink: safeLink,
  };
}

/** Withdraws the app's access at Google, which ends the login on every device. */
export async function disconnectDrive(browserToken = "") {
  const { refreshToken: serverToken } = getCredentials();
  const refreshToken = browserToken || serverToken;
  if (refreshToken) {
    // Awaited: a serverless function may be frozen as soon as it has answered.
    await fetch(OAUTH_REVOKE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: refreshToken }),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => undefined);
  }
  runtime.sessions.clear();
  dropServerToken();
}

export interface DriveStatus {
  configured: boolean;
  connected: boolean;
  email: string | null;
  displayName: string | null;
  folderUrl: string | null;
}

export const noDrive = (configured: boolean): DriveStatus =>
  ({ configured, connected: false, email: null, displayName: null, folderUrl: null });

/** Throws DriveLoginExpired when Google rejects the login. */
export async function getDriveStatus(browserToken = ""): Promise<DriveStatus> {
  const { configured, connected } = getCredentials();
  if (!configured || (!connected && !browserToken)) return noDrive(configured);
  const session = driveSession(browserToken);
  try {
    const account = await fetchAccountInfo(session);
    return {
      configured,
      connected: true,
      email: account?.email ?? null,
      displayName: account?.displayName ?? null,
      folderUrl: session.folderId ? `https://drive.google.com/drive/folders/${encodeURIComponent(session.folderId)}` : null,
    };
  } catch (error) {
    if (error instanceof DriveLoginExpired) throw error;
    return noDrive(configured);
  }
}
