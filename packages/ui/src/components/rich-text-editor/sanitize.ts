import { isEmptyHtml } from './htmlText';

const ALLOWED_TAGS = new Set([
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
]);

/** No `style` — CSS injection / tracking via style attributes. */
const ALLOWED_ATTR = new Set(['href', 'target', 'rel', 'class', 'data-icon']);

/**
 * Node/SSR-safe HTML sanitize — no jsdom / isomorphic-dompurify.
 * (isomorphic-dompurify → html-encoding-sniffer@6 → ERR_REQUIRE_ESM on Next.)
 * Listing HTML is already OWASP-sanitized on save; this is defense-in-depth.
 * Same algorithm on server and client so RichTextViewer hydration stays stable.
 */
function purify(dirty: string): string {
  return serverSanitize(dirty);
}

function sanitizeOpenTag(tag: string, rawAttrs: string): string {
  const name = tag.toLowerCase();
  if (!ALLOWED_TAGS.has(name)) return '';
  if (name === 'br') return '<br>';

  const attrs: string[] = [];
  const attrRe =
    /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(rawAttrs)) !== null) {
    const attrName = m[1].toLowerCase();
    if (attrName.startsWith('on')) continue;
    if (!ALLOWED_ATTR.has(attrName)) continue;
    const value = m[2] ?? m[3] ?? m[4] ?? '';
    if (attrName === 'href') {
      const trimmed = value.trim();
      if (/^(javascript|data|vbscript):/i.test(trimmed)) continue;
      if (trimmed && !/^(https?:|mailto:|\/|#)/i.test(trimmed)) continue;
      attrs.push(`href="${escapeAttr(trimmed)}"`);
      continue;
    }
    if (attrName === 'target') {
      if (value === '_blank') {
        attrs.push('target="_blank"');
        attrs.push('rel="noopener noreferrer"');
      }
      continue;
    }
    if (attrName === 'rel') {
      attrs.push(`rel="${escapeAttr(value || 'noopener noreferrer')}"`);
      continue;
    }
    attrs.push(`${attrName}="${escapeAttr(value)}"`);
  }

  if (name === 'a' && !attrs.some((a) => a.startsWith('href='))) {
    return '';
  }
  return attrs.length ? `<${name} ${attrs.join(' ')}>` : `<${name}>`;
}

/** Lightweight allowlist strip — no jsdom. */
function serverSanitize(html: string): string {
  let out = html
    .replace(/<(script|iframe|object|embed|form|link|meta|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|iframe|object|embed|link|meta|style)\b[^>]*\/?>/gi, '');

  out = out.replace(/<\/([a-z0-9]+)\s*>/gi, (_full, tag: string) => {
    const name = tag.toLowerCase();
    if (name === 'br') return '';
    return ALLOWED_TAGS.has(name) ? `</${name}>` : '';
  });

  out = out.replace(/<([a-z0-9]+)(\s[^>]*)?\s*\/?>/gi, (_full, tag: string, rawAttrs?: string) => {
    const name = tag.toLowerCase();
    if (name === 'br') return '<br>';
    return sanitizeOpenTag(name, rawAttrs ?? '');
  });

  return out;
}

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

  out = out.replace(
    /&lt;span\b[\s\S]*?data-icon\s*=\s*(?:&quot;|"|&#39;|')(https?:\/\/[\s\S]*?)(?:&quot;|"|&#39;|')[\s\S]*?(?:&gt;|>)([\s\S]*?)(?:&lt;\/span\s*&gt;|<\/span\s*>)/gi,
    (_m, url: string, inner: string) =>
      linkFromUrl(decodeHtmlEntitiesOnce(url).trim(), decodeHtmlEntitiesOnce(inner)),
  );

  out = out.replace(
    /<span\b[^>]*?\sdata-icon\s*=\s*(["'])(https?:\/\/[^"']*)\1[^>]*>([\s\S]*?)<\/span>/gi,
    (_full, _q: string, iconId: string, inner: string) =>
      linkFromUrl(decodeHtmlEntitiesOnce(iconId.trim()), inner),
  );

  out = out.replace(
    /<span\b[^>]*?\sdata-icon\s*=\s*(["'])(?!https?:\/\/)[^"']*\1[^>]*>([\s\S]*?)<\/span>/gi,
    (_full, _q: string, inner: string) => inner,
  );

  return out;
}

/** Sanitize HTML for storage / display (SSR-safe; no jsdom). */
export function sanitizeHtml(dirty: string): string {
  if (!dirty) return '';
  let prepared = normalizeIconSpans(decodeEscapedHtml(dirty));
  if (hasEscapedHtmlTags(prepared) || /&lt;span\b/i.test(prepared)) {
    prepared = normalizeIconSpans(decodeEscapedHtml(prepared));
  }
  const clean = purify(prepared);
  return isEmptyHtml(clean) ? '' : clean;
}

export { plainTextFromHtml, isEmptyHtml } from './htmlText';
