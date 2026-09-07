/** Splits a single "Ad Soyad" input into { firstName, lastName } — first word is the first
 *  name, everything after is the last name (collapses repeated whitespace first). A single
 *  word (no space) becomes firstName with an empty lastName. */
export function splitPersonName(full: string): { firstName: string; lastName: string } {
  const trimmed = full.trim().replace(/\s+/g, ' ');
  const sep = trimmed.indexOf(' ');
  return sep < 0
    ? { firstName: trimmed, lastName: '' }
    : { firstName: trimmed.slice(0, sep), lastName: trimmed.slice(sep + 1) };
}

/** Reverse of splitPersonName — joins firstName/lastName into one display string. */
export function joinPersonName(firstName?: string | null, lastName?: string | null): string {
  return [firstName, lastName].filter(Boolean).join(' ').trim();
}
