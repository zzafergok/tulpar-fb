import type { AuthUser } from '@/stores/use-auth-store';

export class BackendProxyError extends Error {
  public readonly status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = 'BackendProxyError';
    this.status = status;
  }
}

export interface BackendProxyResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T;
  message?: string;
}

export interface NormalizedAuthUser extends AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
}

export interface NormalizedAuthResult {
  token: string;
  user: NormalizedAuthUser;
  message: string;
}

const DEFAULT_TIMEOUT_MS = 10_000;

function normalizePath(path: string | undefined, fallback: string): string {
  const value = path?.trim() || fallback;
  return value.startsWith('/') ? value : `/${value}`;
}

export function getBackendApiUrl(): string | null {
  const raw = process.env.BACKEND_API_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/+$/, '');
}

export function hasExternalBackend(): boolean {
  return getBackendApiUrl() !== null;
}

export function getBackendPaths() {
  return {
    login: normalizePath(process.env.BACKEND_LOGIN_PATH, '/auth/login'),
    register: normalizePath(
      process.env.BACKEND_REGISTER_PATH,
      '/auth/register',
    ),
    me: normalizePath(process.env.BACKEND_ME_PATH, '/auth/profile'),
    logout: normalizePath(process.env.BACKEND_LOGOUT_PATH, '/auth/logout'),
  };
}

/**
 * Normalizes user payloads from Node.js, Rust, Go, or Python REST backends.
 */
export function normalizeUserRecord(
  rawUser: unknown,
  fallbackRole: 'user' | 'admin' = 'user',
): NormalizedAuthUser | null {
  if (!rawUser || typeof rawUser !== 'object') return null;
  const record = rawUser as Record<string, unknown>;

  const rawId = record.id ?? record.uuid ?? record.sub ?? record.user_id;
  const id = typeof rawId === 'string' ? rawId : rawId ? String(rawId) : '';
  const email = typeof record.email === 'string' ? record.email : '';
  if (!id || !email) return null;

  const fullName =
    typeof record.name === 'string' && record.name.trim()
      ? record.name.trim()
      : typeof record.full_name === 'string' && record.full_name.trim()
        ? record.full_name.trim()
        : [record.firstName, record.lastName]
            .filter((part): part is string => typeof part === 'string' && Boolean(part.trim()))
            .join(' ') || email.split('@')[0];

  const rawRole = typeof record.role === 'string' ? record.role.toLowerCase() : '';
  const role: 'user' | 'admin' =
    rawRole === 'admin' || rawRole === 'superadmin' || record.is_admin === true
      ? 'admin'
      : rawRole === 'user'
        ? 'user'
        : fallbackRole;

  return { id, email, name: fullName, role };
}

/**
 * Normalizes auth responses from flat ({ token, access_token, user }) or
 * enveloped ({ data: { user, tokens: { accessToken } } }) PostgreSQL backends.
 */
export function normalizeAuthPayload(
  payload: unknown,
  fallbackRole: 'user' | 'admin' = 'user',
): NormalizedAuthResult | null {
  if (!payload || typeof payload !== 'object') return null;

  const root = payload as Record<string, unknown>;
  const dataLayer =
    root.data && typeof root.data === 'object'
      ? (root.data as Record<string, unknown>)
      : root;

  const tokensObj =
    dataLayer.tokens && typeof dataLayer.tokens === 'object'
      ? (dataLayer.tokens as Record<string, unknown>)
      : null;

  const rawToken =
    dataLayer.token ??
    dataLayer.accessToken ??
    dataLayer.access_token ??
    tokensObj?.accessToken ??
    tokensObj?.access_token ??
    root.token ??
    root.access_token;

  const rawUser = dataLayer.user ?? root.user ?? dataLayer;
  if (typeof rawToken !== 'string' || !rawToken) return null;

  const user = normalizeUserRecord(rawUser, fallbackRole);
  if (!user) return null;

  const message =
    typeof root.message === 'string' && root.message
      ? root.message
      : 'Giriş başarılı';

  return { token: rawToken, user, message };
}

function extractErrorMessage(parsed: unknown): string | undefined {
  if (!parsed || typeof parsed !== 'object') return undefined;
  const obj = parsed as Record<string, unknown>;
  if (typeof obj.message === 'string' && obj.message) return obj.message;
  if (typeof obj.detail === 'string' && obj.detail) return obj.detail;
  if (obj.error && typeof obj.error === 'object') {
    const nested = (obj.error as Record<string, unknown>).message;
    if (typeof nested === 'string' && nested) return nested;
  }
  return undefined;
}

export async function proxyToBackend<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<BackendProxyResult<T>> {
  const baseUrl = getBackendApiUrl();
  if (!baseUrl) {
    throw new BackendProxyError('BACKEND_API_URL yapılandırılmamış.', 500);
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const headers = new Headers(init.headers);
    if (!headers.has('Content-Type') && init.body) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${baseUrl}${normalizedPath}`, {
      ...init,
      headers,
      signal: controller.signal,
      cache: 'no-store',
    });

    let parsed: unknown = null;
    try {
      parsed = await response.json();
    } catch {
      parsed = null;
    }

    return {
      ok: response.ok,
      status: response.status,
      data: parsed as T,
      message: extractErrorMessage(parsed),
    };
  } catch (error) {
    throw new BackendProxyError(
      error instanceof Error && error.name === 'AbortError'
        ? 'Backend servisi zaman aşımına uğradı.'
        : 'Backend servisine bağlanılamadı.',
      502,
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
