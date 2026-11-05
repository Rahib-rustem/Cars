/** Where a user's own "Kabinet" link should point — dealers manage listings from the
 * dashboard, everyone else (buyers, admins) from the account pages. */
export function accountHref(role: string | undefined): string {
  // Only dealers have a /dashboard: its page guard and /api/dashboard/** are DEALER-only. Admins
  // were sent there too and landed on a blank page that bounced home (2026-10-21).
  if (role === 'DEALER') return '/dashboard';
  return '/account';
}
