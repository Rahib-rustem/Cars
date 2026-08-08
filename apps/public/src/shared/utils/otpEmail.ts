/** Synthetic system emails that must never be shown as real contact addresses. */
export function isSyntheticEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return (
    email.endsWith('@otp.placeholder') ||
    email.endsWith('@avtoline.az.local') ||
    // legacy seed domain
    email.endsWith('@cars.az.local')
  );
}

/** Display email only when it is a real user-facing address. */
export function displayEmail(email: string | null | undefined): string | null {
  return isSyntheticEmail(email) ? null : (email ?? null);
}
