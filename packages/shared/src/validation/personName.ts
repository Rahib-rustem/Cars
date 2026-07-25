/**
 * Lightweight person-name checks for listing contact / profile.
 * Not a full moderation system — blocks obvious insults/spam in names.
 */

const PROFANE_RE =
  /(?:^|[^\p{L}\p{N}])(?:amc[ıi]q|amciq|göt|got|sik[dt]?ir|sikim|orospu|pezevenk|pezeveng|gavad|axmaq|gerizekal[ıi]|mal[ıi]yasan|fuck(?:er|ing)?|shit|bitch|asshole|cunt|dickhead|blya+|сука|хуй|пизд|ебан|мудак|дебил)(?:$|[^\p{L}\p{N}])/iu;

/** True when the name looks like an insult / spam rather than a person name. */
export function containsProfanePersonName(raw: string): boolean {
  const name = raw.trim().replace(/\s+/g, ' ');
  if (!name) return false;
  return PROFANE_RE.test(name);
}

/** Split a display name into first + remaining last parts. */
export function splitDisplayName(raw: string): { firstName: string; lastName: string } {
  const parts = raw.trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}
