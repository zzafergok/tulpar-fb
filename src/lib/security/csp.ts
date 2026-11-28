/**
 * Builds a per-request Content-Security-Policy header using a cryptographic nonce.
 * Allows same-origin and configured external backend API connections.
 */
export function buildContentSecurityPolicy(nonce: string): string {
  const isDev = process.env.NODE_ENV === 'development';
  const isProd = process.env.NODE_ENV === 'production';

  const imgSources = [
    "img-src 'self' blob: data:",
    'https://images.unsplash.com',
  ];

  const apiOrigin = (() => {
    const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
    if (!raw || !raw.startsWith('http')) return null;
    try {
      return new URL(raw).origin;
    } catch {
      return null;
    }
  })();

  const connectSources = [
    "connect-src 'self'",
    ...(apiOrigin ? [apiOrigin] : []),
  ];

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    imgSources.join(' '),
    "font-src 'self' data:",
    connectSources.join(' '),
    "frame-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isProd ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}
