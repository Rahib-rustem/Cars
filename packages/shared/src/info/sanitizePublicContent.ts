import {
  PUBLIC_AI_FEATURES_ENABLED,
  PUBLIC_SHOWROOM_PROGRAM_ENABLED,
} from '../product/flags';
import {
  containsPausedDealerLexicon,
  scrubPausedDealerCopy,
  scrubPausedDealerTree,
} from './scrubPausedDealerCopy';
import type { InfoPageContent, InfoPageId, LegalSection } from './types';

/** Info pages that must not be public while the showroom program is off. */
export const HIDDEN_PUBLIC_INFO_PAGE_IDS: ReadonlySet<InfoPageId> = new Set(['dealers-help']);

export function isPublicInfoPageId(pageId: InfoPageId): boolean {
  if (PUBLIC_SHOWROOM_PROGRAM_ENABLED) return true;
  return !HIDDEN_PUBLIC_INFO_PAGE_IDS.has(pageId);
}

/** Temporary public support inbox until branded mail is live. */
const TEMP_SUPPORT_EMAIL = 'support.avtoline@gmail.com';

/** Legacy product name / premature branded inbox still present in some CMS rows. */
export function rebrandLegacyProductCopy<T>(value: T): T {
  const raw = JSON.stringify(value);
  if (!/cars\.az|support@avtoline\.az|abuse@avtoline\.az/i.test(raw)) return value;

  const next = raw
    .replace(/support@avtoline\.az/gi, TEMP_SUPPORT_EMAIL)
    .replace(/support@cars\.az/gi, TEMP_SUPPORT_EMAIL)
    .replace(/abuse@avtoline\.az/gi, TEMP_SUPPORT_EMAIL)
    .replace(/abuse@cars\.az/gi, TEMP_SUPPORT_EMAIL)
    .replace(/dealers@cars\.az/gi, 'dealers@avtoline.az')
    .replace(/@cars\.az\b/gi, '@avtoline.az')
    .replace(/Cars\.az/g, 'Avtoline')
    .replace(/cars\.az/gi, 'Avtoline')
    // Known CMS copy bugs / jargon still present in older published rows
    .replace(/tolandığını/g, 'toplandığını')
    .replace(/Security and CSRF protection/g, 'Account and form security')
    .replace(/Təhlükəsizlik və CSRF qorunması/g, 'Hesab və forma təhlükəsizliyi')
    .replace(/Безопасность и CSRF/g, 'Безопасность аккаунта и форм')
    .replace(/ — free or paid add-ons — /g, ' ')
    .replace(/ — pulsuz və ya ödənişli əlavələrdən asılı olmayaraq — /g, ' ')
    .replace(/ — бесплатное или с платными опциями — /g, ' ');

  try {
    return JSON.parse(next) as T;
  } catch {
    return value;
  }
}

/** Car-interior "salon" photo tips — keep these. */
function isCarInteriorSalonCopy(text: string): boolean {
  return /ön.*salon|salonun ön|salonu və|салон \(кроме|салон\)|interior|cabin|передн.*салон|salon şək|salon fot|фото.*салон|салон необязат/i.test(
    text,
  );
}

function isPausedAiMarketing(text: string): boolean {
  if (PUBLIC_AI_FEATURES_ENABLED) return false;
  return /\bAI\b|аğıllı|умн(ый|ыми|ее)|smart filter|qiymət analiz|price analys|AI-анализ|AI-поиск|AI axtarış|AI-значок|AI price|təbii dil|natural-language|агиллı axtarış/i.test(
    text,
  );
}

function isPausedShowroomMarketing(text: string): boolean {
  if (PUBLIC_SHOWROOM_PROGRAM_ENABLED) return false;
  if (isCarInteriorSalonCopy(text) && !containsPausedDealerLexicon(text)) return false;
  // Residual diler/dealer after scrub failed, or showroom-program marketing
  return (
    containsPausedDealerLexicon(text) ||
    /doğrulanmış salon|salonların doğrulan|real salon|verified salon|verified showroom|проверенн(ый|ые) салон|salon doğrul|«Salon»|Salon»|Official badge|«Rəsmi»|\bavtosalon\b|showroom verification|верификац(ия|ии) салона|Salon badge|nişanı verilir|rəsmi salon|official (dealer|showroom)|официальн(ый|ых) (салон|дилер)|salon profill|salon profile|dealers@|Adi satıcı:\s*\d+|Regular seller:\s*\d+|Обычный продавец:\s*\d+|50 aktiv elan|50 active listings|значок Salon/i.test(
      text,
    )
  );
}

function isPausedMarketingCopy(text: string): boolean {
  return isPausedAiMarketing(text) || isPausedShowroomMarketing(text);
}

function scrubText(text: string): string {
  return scrubPausedDealerCopy(text);
}

function filterParagraphs(paragraphs: string[] | undefined): string[] | undefined {
  if (!paragraphs) return paragraphs;
  return paragraphs
    .map(scrubText)
    .filter((p) => p.trim().length > 0 && !isPausedMarketingCopy(p));
}

function filterBullets(bullets: string[] | undefined): string[] | undefined {
  if (!bullets) return bullets;
  return bullets
    .map(scrubText)
    .filter((b) => b.trim().length > 0 && !isPausedMarketingCopy(b));
}

function filterLegalSections(sections: LegalSection[]): LegalSection[] {
  return sections
    .filter((s) => {
      if (!PUBLIC_SHOWROOM_PROGRAM_ENABLED && s.id === 'dealers') return false;
      return true;
    })
    .map((s) => ({
      ...s,
      title: scrubText(s.title),
      paragraphs: filterParagraphs(s.paragraphs) ?? [],
      bullets: filterBullets(s.bullets),
    }))
    .filter((s) => s.paragraphs.length > 0 || (s.bullets?.length ?? 0) > 0);
}

/**
 * Strip paused AI / showroom marketing from CMS or fallback info content.
 * Always rebrands legacy Cars.az copy to Avtoline.
 * Strict dealer lexicon rewrite runs on every public info payload.
 */
export function sanitizePublicInfoContent(content: InfoPageContent): InfoPageContent {
  const branded = scrubPausedDealerTree(rebrandLegacyProductCopy(content));

  switch (branded.type) {
    case 'about': {
      return {
        ...branded,
        meta: {
          ...branded.meta,
          title: scrubText(branded.meta.title),
          description: scrubText(
            isPausedMarketingCopy(branded.meta.description)
              ? branded.meta.description
                  .replace(/\bAI\b[^.]*\.?/gi, '')
                  .replace(/doğrulanmış salonlar,?\s*/gi, '')
                  .replace(/verified (dealers|showrooms|sellers),?\s*/gi, '')
                  .replace(/проверенные салоны,?\s*/gi, '')
                  .replace(/\s{2,}/g, ' ')
                  .trim()
              : branded.meta.description,
          ),
        },
        hero: {
          ...branded.hero,
          title: scrubText(branded.hero.title),
          subtitle: branded.hero.subtitle
            ? scrubText(
                branded.hero.subtitle
                  .replace(/daha ağıllı/gi, 'daha rahat')
                  .replace(/smarter/gi, 'easier')
                  .replace(/умнее/gi, 'удобнее'),
              )
            : branded.hero.subtitle,
        },
        mission: {
          ...branded.mission,
          title: scrubText(branded.mission.title),
          paragraphs: filterParagraphs(branded.mission.paragraphs) ?? [],
        },
        values: branded.values
          .map((v) => ({
            ...v,
            title: scrubText(v.title),
            description: scrubText(v.description),
          }))
          .filter(
            (v) =>
              !isPausedMarketingCopy(v.title + ' ' + v.description) &&
              !/innovasiya|innovation|инновац/i.test(v.title),
          ),
      };
    }
    case 'contact':
      return {
        ...branded,
        responseNote: '',
        hero: {
          ...branded.hero,
          title: scrubText(branded.hero.title),
          subtitle: '',
        },
        channels: branded.channels
          .filter((c) => {
            if (c.id === 'abuse' || c.id === 'dealers') return false;
            if (/dealers@/i.test(c.value) || /dealers@/i.test(c.href ?? '')) return false;
            return true;
          })
          .map((c) => {
            const { hint, ...rest } = c;
            return {
              ...rest,
              label: scrubText(c.label),
              value: scrubText(c.value),
              ...(c.id !== 'hours' && hint ? { hint: scrubText(hint) } : {}),
            };
          }),
        topics: branded.topics
          .map((t) => ({ ...t, label: scrubText(t.label) }))
          .filter((t) => {
            if (PUBLIC_SHOWROOM_PROGRAM_ENABLED) return true;
            if (isPausedShowroomMarketing(t.label)) return false;
            const href = t.href;
            return (
              !href.includes('/komek/avtosalonlar') &&
              !href.includes('/avtosalonlar') &&
              !href.includes('/help/dealers') &&
              href !== '/avtosalonlar' &&
              !href.startsWith('/avtosalonlar/') &&
              href !== '/dealers' &&
              !href.startsWith('/dealers/')
            );
          }),
      };
    case 'faq':
      return {
        ...branded,
        meta: {
          ...branded.meta,
          title: scrubText(branded.meta.title),
          description: scrubText(branded.meta.description),
        },
        hero: {
          ...branded.hero,
          title: scrubText(branded.hero.title),
          subtitle: branded.hero.subtitle ? scrubText(branded.hero.subtitle) : branded.hero.subtitle,
        },
        categories: branded.categories
          .map((cat) => ({
            ...cat,
            title: scrubText(cat.title),
            items: cat.items
              .filter((item) => {
                if (!PUBLIC_SHOWROOM_PROGRAM_ENABLED && item.id === 'verification') return false;
                if (!String(item.answer ?? '').trim()) return false;
                return !isPausedMarketingCopy(item.question + ' ' + item.answer);
              })
              .map((item) => ({
                ...item,
                question: scrubText(item.question),
                answer: scrubText(item.answer),
              })),
          }))
          .filter((cat) => cat.items.length > 0),
      };
    case 'legal':
      return {
        ...branded,
        meta: {
          ...branded.meta,
          title: scrubText(branded.meta.title),
          description: scrubText(branded.meta.description),
        },
        hero: {
          ...branded.hero,
          title: scrubText(branded.hero.title),
          subtitle: branded.hero.subtitle ? scrubText(branded.hero.subtitle) : branded.hero.subtitle,
        },
        sections: filterLegalSections(branded.sections),
      };
    default:
      return branded;
  }
}

/** Dev/CI helper — throws if sanitized payload still contains dealer lexicon. */
export function assertNoPausedDealerLexicon(content: InfoPageContent, label = 'info'): void {
  if (PUBLIC_SHOWROOM_PROGRAM_ENABLED) return;
  const flat = JSON.stringify(sanitizePublicInfoContent(content));
  if (containsPausedDealerLexicon(flat)) {
    throw new Error(`[strict] ${label} still contains paused dealer lexicon after sanitize`);
  }
}
