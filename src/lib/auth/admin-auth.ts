import 'server-only';

import {
  getBackendPaths,
  hasExternalBackend,
  normalizeAuthPayload,
  proxyToBackend,
} from '@/lib/api/backend-proxy';
import { demoLoginCredentials } from '@/lib/auth/demo-credentials';

export type AdminAuthResult =
  | {
      ok: true;
      user: { id: string; email: string; name: string; role: 'admin' };
      backendToken?: string;
    }
  | {
      ok: false;
      status: 401 | 403 | 502;
      message: string;
    };

function isDemoAdminAllowed(): boolean {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.ALLOW_DEMO_AUTH === 'true'
  );
}

function matchesDemoAdmin(email: string, password: string): boolean {
  return (
    email.trim().toLowerCase() === demoLoginCredentials.admin.email &&
    password === demoLoginCredentials.admin.password
  );
}

/**
 * Authenticates an administrator via the configured PostgreSQL REST backend,
 * or demo admin credentials outside production when ALLOW_DEMO_AUTH=true.
 */
export async function authenticateAdmin(
  email: string,
  password: string,
): Promise<AdminAuthResult> {
  if (isDemoAdminAllowed() && matchesDemoAdmin(email, password)) {
    return {
      ok: true,
      user: {
        id: 'admin_123',
        email: demoLoginCredentials.admin.email,
        name: 'ADMIN',
        role: 'admin',
      },
    };
  }

  if (!hasExternalBackend()) {
    return {
      ok: false,
      status: 401,
      message: 'Yönetici e-posta veya şifresi hatalı.',
    };
  }

  const paths = getBackendPaths();
  const backendResult = await proxyToBackend(paths.login, {
    method: 'POST',
    body: JSON.stringify({ email, password, isAdmin: true }),
  });

  if (!backendResult.ok) {
    return {
      ok: false,
      status: backendResult.status === 403 ? 403 : 401,
      message: backendResult.message ?? 'Yönetici e-posta veya şifresi hatalı.',
    };
  }

  const normalized = normalizeAuthPayload(backendResult.data, 'user');
  if (!normalized) {
    return {
      ok: false,
      status: 502,
      message: 'Backend kimlik doğrulama yanıtı geçersiz.',
    };
  }

  if (normalized.user.role !== 'admin') {
    return {
      ok: false,
      status: 403,
      message: 'Bu hesap yönetici yetkisine sahip değil.',
    };
  }

  return {
    ok: true,
    user: {
      id: normalized.user.id,
      email: normalized.user.email,
      name: normalized.user.name,
      role: 'admin',
    },
    backendToken: normalized.token,
  };
}
