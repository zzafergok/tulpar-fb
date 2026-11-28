import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { authenticateAdmin } from '@/lib/auth/admin-auth';
import { demoLoginCredentials } from '@/lib/auth/demo-credentials';

describe('authenticateAdmin', () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
    vi.clearAllMocks();
  });

  it('rejects arbitrary credentials even when demo auth is enabled', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('ALLOW_DEMO_AUTH', 'true');
    delete process.env.BACKEND_API_URL;

    const result = await authenticateAdmin(
      'attacker@evil.com',
      'anyPassword123',
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(401);
    }
  });

  it('accepts configured demo admin credentials in non-production when ALLOW_DEMO_AUTH=true', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('ALLOW_DEMO_AUTH', 'true');
    delete process.env.BACKEND_API_URL;

    const result = await authenticateAdmin(
      demoLoginCredentials.admin.email,
      demoLoginCredentials.admin.password,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.user.role).toBe('admin');
    }
  });

  it('rejects demo admin credentials in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOW_DEMO_AUTH', 'true');
    delete process.env.BACKEND_API_URL;

    const result = await authenticateAdmin(
      demoLoginCredentials.admin.email,
      demoLoginCredentials.admin.password,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(401);
    }
  });

  it('authenticates admin via external PostgreSQL backend and rejects non-admin roles', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BACKEND_API_URL', 'http://localhost:3001/api');

    globalThis.fetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: {
            user: { id: 'usr_1', email: 'user@example.com', role: 'user' },
            tokens: { accessToken: 'tok_123' },
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }) as typeof fetch;

    const nonAdmin = await authenticateAdmin(
      'user@example.com',
      'Password123!',
    );
    expect(nonAdmin.ok).toBe(false);
    if (!nonAdmin.ok) {
      expect(nonAdmin.status).toBe(403);
    }

    globalThis.fetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          token: 'admin_tok_999',
          user: { id: 'adm_1', email: 'admin@example.com', role: 'ADMIN' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }) as typeof fetch;

    const admin = await authenticateAdmin('admin@example.com', 'Password123!');
    expect(admin.ok).toBe(true);
    if (admin.ok) {
      expect(admin.user.role).toBe('admin');
      expect(admin.backendToken).toBe('admin_tok_999');
    }
  });
});
