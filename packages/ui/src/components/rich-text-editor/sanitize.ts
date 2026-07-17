import DOMPurify from 'dompurify';
import { isEmptyHtml } from './htmlText';

const ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'h2',
  'h3',
  'ul',
  'ol',
  'li',
  'a',
  'span',
];

const ALLOWED_ATTR = ['href', 'target', 'rel', 'style', 'class', 'data-icon'];

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function decodeHtmlEntitiesOnce(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCharCode(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, '&');
}

/** True when the string still contains entity-encoded tags (incl. double-encoded). */
export function hasEscapedHtmlTags(html: string): boolean {
  return /&(?:amp;)*lt;\/?[a-z]|&#0*60;|&#x0*3c;/i.test(html);
}

/**
 * TipTap drops unknown tags and stores them as text entities:
 * `<li>&lt;span data-icon="…"&gt;📍&lt;/span&gt;</li>`.
 * Decode until stable (handles double-encoding).
 */
export function decodeEscapedHtml(html: string): string {
  if (!html) return html;
  let out = html;
  for (let i = 0; i < 5; i++) {
    if (!hasEscapedHtmlTags(out)) break;
    const next = decodeHtmlEntitiesOnce(out);
    if (next === out) break;
    out = next;
  }
  return out;
}

function linkFromUrl(url: string, inner: string): string {
  const label = inner.replace(/\s+/g, ' ').trim() || '📍';
  return `<a href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

/**
 * Promote broken icon spans (URL stuffed into data-icon) into real links.
 * Also catches still-escaped variants TipTap left as text.
 */
export function normalizeIconSpans(html: string): string {
  let out = html;

  // Escaped form — allow `&gt;` or literal `>`, and attrs that contain `&amp;`
  out = out.replace(
    /&lt;span\b[\s\S]*?data-icon\s*=\s*(?:&quot;|"|&#39;|')(https?:\/\/[\s\S]*?)(?:&quot;|"|&#39;|')[\s\S]*?(?:&gt;|>)([\s\S]*?)(?:&lt;\/span\s*&gt;|<\/span\s*>)/gi,
    (_m, url: string, inner: string) =>
      linkFromUrl(decodeHtmlEntitiesOnce(url).trim(), decodeHtmlEntitiesOnce(inner)),
  );

  // Real span nodes with http(s) in data-icon → clickable link
  out = out.replace(
    /<span\b[^>]*?\sdata-icon\s*=\s*(["'])(https?:\/\/[^"']*)\1[^>]*>([\s\S]*?)<\/span>/gi,
    (_full, _q: string, iconId: string, inner: string) =>
      linkFromUrl(decodeHtmlEntitiesOnce(iconId.trim()), inner),
  );

  // Curated icon id — keep glyph only (no custom TipTap node)
  out = out.replace(
    /<span\b[^>]*?\sdata-icon\s*=\s*(["'])(?!https?:\/\/)[^"']*\1[^>]*>([\s\S]*?)<\/span>/gi,
    (_full, _q: string, inner: string) => inner,
  );

  return out;
}

/** Sanitize HTML for storage / display. */
export function sanitizeHtml(dirty: string): string {
  if (!dirty) return '';
  // Decode first so escaped TipTap junk becomes real tags, then promote icon spans
  let prepared = normalizeIconSpans(decodeEscapedHtml(dirty));
  // Second pass if any escaped spans remain after mixed content
  if (hasEscapedHtmlTags(prepared) || /&lt;span\b/i.test(prepared)) {
    prepared = normalizeIconSpans(decodeEscapedHtml(prepared));
  }
  if (typeof window === 'undefined') {
    const stripped = prepared
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '');
    return isEmptyHtml(stripped) ? '' : stripped;
  }
  const clean = DOMPurify.sanitize(prepared, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: true,
    ADD_ATTR: ['target'],
  });
  return isEmptyHtml(clean) ? '' : clean;
}

export { plainTextFromHtml, isEmptyHtml } from './htmlText';
