import {
  getBackendPaths,
  hasExternalBackend,
  normalizeAuthPayload,
  proxyToBackend,
} from '@/lib/api/backend-proxy';
import { apiError, apiSuccess } from '@/lib/api/response';
import { withApiRoute } from '@/lib/api/server';
import { authenticateAdmin } from '@/lib/auth/admin-auth';
import { loginSchema } from '@/lib/auth/auth-schema';
import { demoLoginCredentials } from '@/lib/auth/demo-credentials';
import { signToken } from '@/lib/auth/jwt';
import {
  createAdminSession,
  createBackendTokenSession,
  createSession,
} from '@/lib/auth/session';

function isDemoUserAllowed(): boolean {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.ALLOW_DEMO_AUTH === 'true'
  );
}

export const POST = withApiRoute({
  rateLimitPolicy: 'auth_login',
  bodySchema: loginSchema,
  handler: async ({ body, requestId }) => {
    const { email, password, isAdmin } = body;

    if (isAdmin) {
      const adminResult = await authenticateAdmin(email, password);
      if (!adminResult.ok) {
        return apiError(
          {
            code:
              adminResult.status === 403
                ? 'forbidden'
                : adminResult.status === 502
                  ? 'backend_error'
                  : 'invalid_credentials',
            message: adminResult.message,
            retryable: adminResult.status >= 500,
          },
          requestId,
          { status: adminResult.status },
        );
      }

      const token = signToken({
        sub: adminResult.user.id,
        email: adminResult.user.email,
        name: adminResult.user.name,
        role: 'admin',
      });
      await createAdminSession(token);
      if (adminResult.backendToken) {
        await createBackendTokenSession(adminResult.backendToken);
      }

      return apiSuccess(
        {
          message: 'Giriş başarılı',
          token,
          user: adminResult.user,
        },
        requestId,
      );
    }

    if (hasExternalBackend()) {
      const paths = getBackendPaths();
      const backendResult = await proxyToBackend(paths.login, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (!backendResult.ok) {
        return apiError(
          {
            code: 'invalid_credentials',
            message: backendResult.message ?? 'E-posta veya şifre hatalı.',
            retryable: backendResult.status >= 500,
          },
          requestId,
          { status: backendResult.status },
        );
      }

      const normalized = normalizeAuthPayload(backendResult.data, 'user');
      if (!normalized) {
        return apiError(
          {
            code: 'backend_error',
            message: 'Backend kimlik doğrulama yanıt formatı geçersiz.',
            retryable: false,
          },
          requestId,
          { status: 502 },
        );
      }

      const sessionToken = signToken({
        sub: normalized.user.id,
        email: normalized.user.email,
        name: normalized.user.name,
        role: normalized.user.role,
      });

      await createSession(sessionToken);
      await createBackendTokenSession(normalized.token);

      return apiSuccess(
        {
          message: normalized.message,
          token: sessionToken,
          user: normalized.user,
        },
        requestId,
      );
    }

    if (
      isDemoUserAllowed() &&
      email.trim().toLowerCase() === demoLoginCredentials.user.email &&
      password === demoLoginCredentials.user.password
    ) {
      const user = {
        id: 'user_456',
        email: demoLoginCredentials.user.email,
        name: 'DEMO USER',
        role: 'user' as const,
      };
      const token = signToken({
        sub: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      });

      await createSession(token);

      return apiSuccess(
        {
          message: 'Giriş başarılı',
          token,
          user,
        },
        requestId,
      );
    }

    return apiError(
      {
        code: 'invalid_credentials',
        message: 'E-posta veya şifre hatalı.',
        retryable: false,
      },
      requestId,
      { status: 401 },
    );
  },
});
