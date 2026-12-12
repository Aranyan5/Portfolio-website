/**
 * Reconstruct the original /api/* URL after the Vercel rewrite in vercel.json:
 *
 *   { "source": "/api/(.*)", "destination": "/api/index?__path=$1" }
 *
 * Why: the api/[...path].mjs catch-all only matched single-segment paths in
 * production (GET /api/health reached the function, but nested routes such as
 * /api/admin/login and /api/public/site returned a CDN 404). The rewrite sends
 * every /api/* request to the single api/index.mjs function with the rest of
 * the path in the __path query parameter; this helper turns
 * "/api/index?__path=admin/login" back into "/api/admin/login" so Express
 * routing sees the URL the client actually requested.
 *
 * Requests without __path (bare /api, or a direct function hit) are returned
 * unchanged. Other query parameters are preserved; __path itself is removed.
 * Dot segments are dropped so __path can never escape the /api prefix.
 */
export function reconstructApiUrl(rawUrl) {
  if (!rawUrl) return '/api';

  let url;
  try {
    url = new URL(rawUrl, 'http://localhost');
  } catch {
    return rawUrl;
  }

  const pathParam = url.searchParams.get('__path');
  if (pathParam === null) return rawUrl;

  url.searchParams.delete('__path');

  const segments = pathParam
    .replace(/\\/g, '/')
    .split('/')
    .filter((segment) => segment !== '' && segment !== '.' && segment !== '..')
    .map((segment) => encodeURIComponent(segment));

  const pathname = segments.length > 0 ? `/api/${segments.join('/')}` : '/api';
  const query = url.searchParams.toString();
  return query ? `${pathname}?${query}` : pathname;
}
