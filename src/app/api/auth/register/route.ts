import { z } from 'zod';
import {
  getBackendPaths,
  hasExternalBackend,
  normalizeAuthPayload,
  proxyToBackend,
} from '@/lib/api/backend-proxy';
import { apiError, apiSuccess } from '@/lib/api/response';
import { withApiRoute } from '@/lib/api/server';
import { signToken } from '@/lib/auth/jwt';
import { createBackendTokenSession, createSession } from '@/lib/auth/session';

const registerSchema = z.object({
  email: z.string().trim().email('Geçerli bir e-posta adresi giriniz.'),
  password: z.string().min(8, 'Şifre en az 8 karakter olmalıdır.'),
  name: z.string().trim().min(1).max(80).optional(),
});

function isDemoRegisterAllowed(): boolean {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.ALLOW_DEMO_AUTH === 'true'
  );
}

export const POST = withApiRoute({
  rateLimitPolicy: 'auth_register',
  bodySchema: registerSchema,
  handler: async ({ body, requestId }) => {
    const { email, password, name } = body;

    if (hasExternalBackend()) {
      const paths = getBackendPaths();
      const backendResult = await proxyToBackend(paths.register, {
        method: 'POST',
        body: JSON.stringify({ email, password, name }),
      });

      if (!backendResult.ok) {
        return apiError(
          {
            code:
              backendResult.status === 409
                ? 'email_already_exists'
                : 'registration_failed',
            message:
              backendResult.message ??
              'Kayıt oluşturulamadı. E-posta zaten kullanımda olabilir.',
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
            message: 'Backend kayıt yanıt formatı geçersiz.',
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
          message: 'Kayıt başarılı',
          token: sessionToken,
          user: normalized.user,
        },
        requestId,
        { status: 201 },
      );
    }

    if (!isDemoRegisterAllowed()) {
      return apiError(
        {
          code: 'backend_not_configured',
          message: 'Harici backend (BACKEND_API_URL) yapılandırılmamış.',
          retryable: false,
        },
        requestId,
        { status: 503 },
      );
    }

    const displayName = name || email.split('@')[0];
    const uid = `demo_${Date.now()}`;
    const token = signToken({
      sub: uid,
      email,
      name: displayName,
      role: 'user',
    });

    await createSession(token);

    return apiSuccess(
      {
        message: 'Kayıt başarılı',
        token,
        user: {
          id: uid,
          email,
          name: displayName,
          role: 'user',
        },
      },
      requestId,
      { status: 201 },
    );
  },
});
