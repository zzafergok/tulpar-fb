import {
  getBackendPaths,
  hasExternalBackend,
  normalizeUserRecord,
  proxyToBackend,
} from '@/lib/api/backend-proxy';
import { apiError, apiSuccess } from '@/lib/api/response';
import { withApiRoute } from '@/lib/api/server';
import { getBackendToken } from '@/lib/auth/session';

export const GET = withApiRoute({
  requireAuth: true,
  rateLimitPolicy: 'api_default',
  handler: async ({ user, requestId }) => {
    if (!user) {
      return apiError(
        {
          code: 'unauthorized',
          message: 'Oturum doğrulanamadı. Lütfen giriş yapın.',
          retryable: false,
        },
        requestId,
        { status: 401 },
      );
    }

    if (hasExternalBackend()) {
      const backendToken = await getBackendToken();
      if (backendToken) {
        const paths = getBackendPaths();
        const backendResult = await proxyToBackend(paths.me, {
          method: 'GET',
          headers: { Authorization: `Bearer ${backendToken}` },
        });

        if (backendResult.ok) {
          const rawData = backendResult.data as Record<string, unknown> | null;
          const layer =
            rawData?.data && typeof rawData.data === 'object'
              ? (rawData.data as Record<string, unknown>)
              : rawData;
          const freshUser = normalizeUserRecord(
            layer?.user ?? layer,
            user.role,
          );
          if (freshUser) {
            return apiSuccess({ user: freshUser }, requestId);
          }
        }
      }
    }

    return apiSuccess(
      {
        user: {
          id: user.uid,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      },
      requestId,
    );
  },
});
