import { afterEach, describe, expect, it } from 'vitest';
import {
  getBackendApiUrl,
  getBackendPaths,
  hasExternalBackend,
  normalizeAuthPayload,
  normalizeUserRecord,
} from '@/lib/api/backend-proxy';

describe('backend-proxy helpers', () => {
  const originalBackendUrl = process.env.BACKEND_API_URL;
  const originalMePath = process.env.BACKEND_ME_PATH;

  afterEach(() => {
    if (originalBackendUrl === undefined) {
      delete process.env.BACKEND_API_URL;
    } else {
      process.env.BACKEND_API_URL = originalBackendUrl;
    }

    if (originalMePath === undefined) {
      delete process.env.BACKEND_ME_PATH;
    } else {
      process.env.BACKEND_ME_PATH = originalMePath;
    }
  });

  it('detects and normalizes BACKEND_API_URL', () => {
    delete process.env.BACKEND_API_URL;
    expect(hasExternalBackend()).toBe(false);
    expect(getBackendApiUrl()).toBeNull();

    process.env.BACKEND_API_URL = 'http://localhost:3001/api/';
    expect(hasExternalBackend()).toBe(true);
    expect(getBackendApiUrl()).toBe('http://localhost:3001/api');
  });

  it('resolves default and custom backend paths', () => {
    delete process.env.BACKEND_ME_PATH;
    expect(getBackendPaths().me).toBe('/auth/profile');

    process.env.BACKEND_ME_PATH = 'auth/me';
    expect(getBackendPaths().me).toBe('/auth/me');
  });

  it('normalizes flat REST payloads (Rust/Go/Python)', () => {
    const result = normalizeAuthPayload({
      access_token: 'jwt-snake-123',
      user: {
        id: 7,
        email: 'dev@example.com',
        full_name: 'Rust Developer',
        role: 'user',
      },
    });

    expect(result).toEqual({
      message: 'Giriş başarılı',
      token: 'jwt-snake-123',
      user: {
        id: '7',
        email: 'dev@example.com',
        name: 'Rust Developer',
        role: 'user',
      },
    });
  });

  it('normalizes Node.js/Arktos envelope auth payloads', () => {
    const result = normalizeAuthPayload({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: 'usr_42',
          email: 'admin@example.com',
          firstName: 'Ada',
          lastName: 'Lovelace',
          role: 'ADMIN',
        },
        tokens: {
          accessToken: 'pg-jwt-456',
        },
      },
    });

    expect(result).toEqual({
      message: 'Login successful',
      token: 'pg-jwt-456',
      user: {
        id: 'usr_42',
        email: 'admin@example.com',
        name: 'Ada Lovelace',
        role: 'admin',
      },
    });
  });

  it('returns null for invalid user records', () => {
    expect(normalizeUserRecord(null)).toBeNull();
    expect(normalizeUserRecord({ email: 'missing-id@example.com' })).toBeNull();
  });
});
