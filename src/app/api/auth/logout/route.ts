import {
  getBackendPaths,
  hasExternalBackend,
  proxyToBackend,
} from '@/lib/api/backend-proxy';
import { apiSuccess } from '@/lib/api/response';
import { withApiRoute } from '@/lib/api/server';
import {
  destroyAdminSession,
  destroyBackendToken,
  destroySession,
  getBackendToken,
} from '@/lib/auth/session';

export const POST = withApiRoute({
  rateLimitPolicy: 'api_default',
  handler: async ({ requestId }) => {
    if (hasExternalBackend()) {
      const backendToken = await getBackendToken();
      if (backendToken) {
        const paths = getBackendPaths();
        await proxyToBackend(paths.logout, {
          method: 'POST',
          headers: { Authorization: `Bearer ${backendToken}` },
        }).catch(() => undefined);
      }
    }

    await destroySession();
    await destroyAdminSession();
    await destroyBackendToken();

    return apiSuccess({ message: 'Çıkış başarılı' }, requestId);
  },
});
