export const AUTH_TOKEN_KEY = "dhtrawl.auth.token";

function apiBase(): string {
  const runtime = (window as unknown as { __DHTRAWL_API_BASE__?: string })
    .__DHTRAWL_API_BASE__;
  const configured =
    runtime ||
    (import.meta.env.VITE_API_BASE as string | undefined) ||
    "";
  return configured.replace(/\/+$/, "");
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null) {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}

export type TorrentSource = {
  key: string;
  name: string;
  seeders: number | null;
  leechers: number | null;
};

export type TorrentSummary = {
  infoHash: string;
  name: string;
  size: number;
  private: boolean;
  filesStatus: string;
  filesCount: number | null;
  extension: string | null;
  createdAt: string;
  updatedAt: string;
  seeders: number | null;
  leechers: number | null;
  sources: TorrentSource[];
};

export type TorrentFile = {
  index: number;
  path: string;
  extension: string | null;
  size: number;
  createdAt: string;
  updatedAt: string;
};

export type TorrentDetail = TorrentSummary & {
  files: TorrentFile[];
  piecesAvailable: boolean;
};

export type TorrentList = {
  items: TorrentSummary[];
  totalCount: number;
  hasNextPage: boolean;
};

export type AuthProviders = {
  authEnabled: boolean;
  oidcEnabled: boolean;
  localEnabled: boolean;
  apiTokenEnabled?: boolean;
};

export type AuthMe = {
  authenticated: boolean;
  username: string;
  role: string;
  authMethod: string;
};

export type AuthSession = {
  token: string;
  user: {
    id?: string | null;
    username: string;
    role: string;
    enabled?: boolean;
  };
};

async function request<T>(path: string, init: RequestInit = {}, token = getAuthToken()): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${apiBase()}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }
  if (!response.ok) {
    const error = payload as
      | { error?: { message?: string } }
      | null
      | undefined;
    throw new Error(
      error?.error?.message || `HTTP ${response.status} ${response.statusText}`,
    );
  }
  return payload as T;
}

export const api = {
  providers: (signal?: AbortSignal) =>
    request<AuthProviders>("/auth/providers", { signal }),
  me: (signal?: AbortSignal) =>
    request<AuthMe>("/api/v1/auth/me", { signal }),
  login: (username: string, password: string) =>
    request<AuthSession>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  loginWithApiToken: async (token: string) => {
    const candidate = token.trim();
    if (!candidate) throw new Error("请输入 API Token");
    const session = await request<AuthMe>("/api/v1/auth/me", {}, candidate);
    if (!session.authenticated || session.authMethod !== "api_token") {
      throw new Error("API Token 无效");
    }
    setAuthToken(candidate);
    return session;
  },
  logout: async () => {
    try {
      await request<void>("/api/v1/auth/logout", { method: "POST" });
    } finally {
      setAuthToken(null);
    }
  },
  listTorrents: (params: { q: string; limit: number; offset: number }, signal?: AbortSignal) => {
    const query = new URLSearchParams({
      limit: String(params.limit),
      offset: String(params.offset),
      order: "created_at",
      desc: "true",
    });
    if (params.q) query.set("q", params.q);
    return request<TorrentList>(`/api/v1/torrents?${query.toString()}`, {
      signal,
    });
  },
  torrentDetail: (infoHash: string, signal?: AbortSignal) =>
    request<TorrentDetail>(`/api/v1/torrents/${infoHash}`, { signal }),
};

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) {
    return "-";
  }
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 100 || unit === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[unit]}`;
}

export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function magnetUri(infoHash: string, name: string): string {
  return `magnet:?xt=urn:btih:${infoHash}&dn=${encodeURIComponent(name)}`;
}
