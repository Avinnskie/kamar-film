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

interface DriveRuntimeState {
  refreshTokenOverride: string | null;
  disconnected: boolean;
  accessCache: TokenCache | null;
  folderId: string | null;
  account: DriveAccount | null;
  pendingStates: Map<string, number>;
}

const globalForDrive = globalThis as typeof globalThis & { __discaDrive?: DriveRuntimeState };
const runtime: DriveRuntimeState = (globalForDrive.__discaDrive ??= {
  refreshTokenOverride: null,
  disconnected: false,
  accessCache: null,
  folderId: null,
  account: null,
  pendingStates: new Map<string, number>(),
});
runtime.pendingStates ??= new Map<string, number>();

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

function getConfigValue(key: string): string {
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

export async function exchangeCodeForTokens(code: string, origin: string) {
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
  runtime.accessCache = {
    accessToken: payload.access_token,
    expiry: Date.now() + Math.max(60, Number(payload.expires_in || 3600) - 60) * 1000,
  };
  runtime.folderId = null;
  runtime.account = null;

  upsertEnvLocal({ GOOGLE_REFRESH_TOKEN: refreshToken });
  await fetchAccountInfo().catch(() => null);
}

async function getAccessToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh && runtime.accessCache && runtime.accessCache.expiry > Date.now()) {
    return runtime.accessCache.accessToken;
  }

  const { clientId, clientSecret, refreshToken } = getCredentials();
  if (!clientId || !clientSecret || !refreshToken) {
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
      runtime.accessCache = null;
      runtime.refreshTokenOverride = null;
      runtime.disconnected = true;
      runtime.account = null;
      upsertEnvLocal({ GOOGLE_REFRESH_TOKEN: null });
      throw new Error("Sesi Google Drive dicabut atau kedaluwarsa. Hubungkan ulang Drive.");
    }
    throw new Error(payload.error_description || "Gagal menyegarkan token Google Drive.");
  }

  runtime.accessCache = {
    accessToken: payload.access_token,
    expiry: Date.now() + Math.max(60, Number(payload.expires_in || 3600) - 60) * 1000,
  };
  return payload.access_token;
}

async function driveFetch(url: string, init: RequestInit = {}, retried = false): Promise<Response> {
  const token = await getAccessToken(retried);
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers as Record<string, string>),
      Authorization: `Bearer ${token}`,
    },
    signal: AbortSignal.timeout(90_000),
  });

  if (response.status === 401 && !retried) {
    runtime.accessCache = null;
    return driveFetch(url, init, true);
  }
  return response;
}

export async function fetchAccountInfo(): Promise<DriveAccount | null> {
  if (runtime.account) return runtime.account;
  const { connected } = getCredentials();
  if (!connected) return null;

  const response = await driveFetch(`${DRIVE_API}/about?fields=user(displayName,emailAddress)`);
  if (!response.ok) return null;
  const data = (await response.json()) as { user?: { displayName?: string; emailAddress?: string } };
  if (!data.user?.emailAddress) return null;
  runtime.account = {
    email: data.user.emailAddress,
    displayName: data.user.displayName || data.user.emailAddress,
  };
  return runtime.account;
}

/** Cosmetic only: uploads keep working if it fails, and links do not change. */
async function renameFolder(id: string) {
  await driveFetch(`${DRIVE_API}/files/${encodeURIComponent(id)}?fields=id`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: brand.name }),
  }).catch(() => undefined);
}

export async function ensureDriveFolder(): Promise<{ id: string; url: string }> {
  const { pinnedFolderId } = getCredentials();
  if (pinnedFolderId) {
    return {
      id: pinnedFolderId,
      url: `https://drive.google.com/drive/folders/${encodeURIComponent(pinnedFolderId)}`,
    };
  }
  if (runtime.folderId) {
    return {
      id: runtime.folderId,
      url: `https://drive.google.com/drive/folders/${encodeURIComponent(runtime.folderId)}`,
    };
  }

  const params = new URLSearchParams({
    q: FOLDER_QUERY,
    fields: "files(id,name)",
    orderBy: "createdTime",
    pageSize: "1",
  });
  const searchRes = await driveFetch(`${DRIVE_API}/files?${params.toString()}`);
  if (!searchRes.ok) {
    throw new Error(`Gagal memeriksa folder Google Drive (${searchRes.status}).`);
  }
  const searchData = (await searchRes.json()) as { files?: { id: string; name?: string }[] };
  const found = searchData.files?.[0];
  if (found?.id) {
    runtime.folderId = found.id;
    // Folders made before the rename follow the new name; one the user renamed is left alone.
    if (found.name === FORMER_FOLDER_NAME) await renameFolder(found.id);
    return {
      id: runtime.folderId,
      url: `https://drive.google.com/drive/folders/${encodeURIComponent(runtime.folderId)}`,
    };
  }

  const createRes = await driveFetch(`${DRIVE_API}/files?fields=id`, {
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
  runtime.folderId = created.id;
  return {
    id: runtime.folderId,
    url: `https://drive.google.com/drive/folders/${encodeURIComponent(runtime.folderId)}`,
  };
}

export async function uploadFileToDrive(file: File): Promise<{ id: string; name: string; webViewLink: string }> {
  const folder = await ensureDriveFolder();
  const mimeType = file.type || "application/octet-stream";
  const bytes = Buffer.from(await file.arrayBuffer());
  const fields = "id,name,webViewLink";

  const initRes = await driveFetch(`${DRIVE_UPLOAD_API}?uploadType=resumable&fields=${fields}`, {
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

  const putRes = await driveFetch(location, {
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

export async function disconnectDrive() {
  const { refreshToken } = getCredentials();
  if (refreshToken) {
    fetch(`${OAUTH_REVOKE_URL}?token=${encodeURIComponent(refreshToken)}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    }).catch(() => undefined);
  }
  runtime.disconnected = true;
  runtime.refreshTokenOverride = null;
  runtime.accessCache = null;
  runtime.folderId = null;
  runtime.account = null;
  upsertEnvLocal({ GOOGLE_REFRESH_TOKEN: null });
}

export async function getDriveStatus() {
  const creds = getCredentials();
  if (!creds.connected) {
    return {
      configured: creds.configured,
      connected: false,
      email: null,
      displayName: null,
      folderUrl: null,
    };
  }
  try {
    const account = await fetchAccountInfo();
    const folder = runtime.folderId
      ? `https://drive.google.com/drive/folders/${encodeURIComponent(runtime.folderId)}`
      : null;
    return {
      configured: true,
      connected: true,
      email: account?.email ?? null,
      displayName: account?.displayName ?? null,
      folderUrl: folder,
    };
  } catch {
    return {
      configured: creds.configured,
      connected: false,
      email: null,
      displayName: null,
      folderUrl: null,
    };
  }
}
