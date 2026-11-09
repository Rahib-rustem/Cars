/** Private app surfaces — require a session cookie before the page shell loads.
 * `/account/favorites` is exempt: it already supports an anonymous localStorage-backed
 * "local" mode (see FavoritesContext/docs/FAVORITES.md) and must stay reachable without a
 * session, same as favoriting a listing from a car card works without logging in.
 * Shared by the middleware (gate before load) and the API client (where a 401 sends to /login). */
export function isSessionGatedPath(pathname: string): boolean {
  return (
    pathname === '/account' ||
    (pathname.startsWith('/account/') && pathname !== '/account/favorites') ||
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/') ||
    pathname === '/devet'
  );
}
