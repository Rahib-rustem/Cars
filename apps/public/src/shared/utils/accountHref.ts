/** Where a user's own "Kabinet" link should point — dealers/admins manage
 * listings from the dashboard, everyone else from the buyer account pages. */
export function accountHref(role: string | undefined): string {
  if (role === 'DEALER' || role === 'ADMIN') return '/dashboard';
  return '/account';
}
