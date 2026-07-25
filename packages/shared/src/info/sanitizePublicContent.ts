import {
  PUBLIC_AI_FEATURES_ENABLED,
  PUBLIC_SHOWROOM_PROGRAM_ENABLED,
} from '../product/flags';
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
  if (!/cars\.az|support@avtoline\.az/i.test(raw)) return value;

  const next = raw
    .replace(/support@avtoline\.az/gi, TEMP_SUPPORT_EMAIL)
    .replace(/support@cars\.az/gi, TEMP_SUPPORT_EMAIL)
    .replace(/abuse@cars\.az/gi, 'abuse@avtoline.az')
    .replace(/dealers@cars\.az/gi, 'dealers@avtoline.az')
    .replace(/@cars\.az\b/gi, '@avtoline.az')
    .replace(/Cars\.az/g, 'Avtoline')
    .replace(/cars\.az/gi, 'Avtoline');

  try {
    return JSON.parse(next) as T;
  } catch {
    return value;
  }
}

/** Car-interior "salon" photo tips — keep these. */
function isCarInteriorSalonCopy(text: string): boolean {
  return /ön.*salon|salonun ön|salonu və|салон \(кроме|салон\)|interior|cabin|передн.*салон/i.test(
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
  if (isCarInteriorSalonCopy(text)) return false;
  return /doğrulanmış salon|verified salon|проверенный салон|salon doğrul|«Salon»|Salon»|Official badge|«Rəsmi»|avtosalon|showroom verification|верификац(ия|ии) салона|Salon badge|nişanı verilir|diler doğulaması|dealer verification|верификац.*дилер|rəsmi salon|official dealer|официальн(ый|ых) (салон|дилер)|salon profill|salon profile/i.test(
    text,
  );
}

function isPausedMarketingCopy(text: string): boolean {
  return isPausedAiMarketing(text) || isPausedShowroomMarketing(text);
}

function filterParagraphs(paragraphs: string[] | undefined): string[] | undefined {
  if (!paragraphs) return paragraphs;
  return paragraphs.filter((p) => !isPausedMarketingCopy(p));
}

function filterBullets(bullets: string[] | undefined): string[] | undefined {
  if (!bullets) return bullets;
  return bullets.filter((b) => !isPausedMarketingCopy(b));
}

function filterLegalSections(sections: LegalSection[]): LegalSection[] {
  return sections
    .filter((s) => {
      if (!PUBLIC_SHOWROOM_PROGRAM_ENABLED && s.id === 'dealers') return false;
      return true;
    })
    .map((s) => ({
      ...s,
      paragraphs: filterParagraphs(s.paragraphs) ?? [],
      bullets: filterBullets(s.bullets),
    }))
    .filter((s) => s.paragraphs.length > 0 || (s.bullets?.length ?? 0) > 0);
}

/**
 * Strip paused AI / showroom marketing from CMS or fallback info content.
 * Always rebrands legacy Cars.az copy to Avtoline.
 */
export function sanitizePublicInfoContent(content: InfoPageContent): InfoPageContent {
  const branded = rebrandLegacyProductCopy(content);

  switch (branded.type) {
    case 'about': {
      return {
        ...branded,
        meta: {
          ...branded.meta,
          description: isPausedMarketingCopy(branded.meta.description)
            ? branded.meta.description
                .replace(/\bAI\b[^.]*\.?/gi, '')
                .replace(/doğrulanmış salonlar,?\s*/gi, '')
                .replace(/verified (dealers|showrooms),?\s*/gi, '')
                .replace(/проверенные салоны,?\s*/gi, '')
                .replace(/\s{2,}/g, ' ')
                .trim()
            : branded.meta.description,
        },
        hero: {
          ...branded.hero,
          subtitle: branded.hero.subtitle
            ? branded.hero.subtitle
                .replace(/daha ağıllı/gi, 'daha rahat')
                .replace(/smarter/gi, 'easier')
                .replace(/умнее/gi, 'удобнее')
            : branded.hero.subtitle,
        },
        mission: {
          ...branded.mission,
          paragraphs: filterParagraphs(branded.mission.paragraphs) ?? [],
        },
        values: branded.values.filter(
          (v) =>
            !isPausedMarketingCopy(v.title + ' ' + v.description) &&
            !/innovasiya|innovation|инновац/i.test(v.title),
        ),
      };
    }
    case 'contact':
      return {
        ...branded,
        channels: branded.channels.filter(
          (c) =>
            PUBLIC_SHOWROOM_PROGRAM_ENABLED ||
            (c.id !== 'dealers' &&
              !/dealers@/i.test(c.value) &&
              !/dealers@/i.test(c.href ?? '')),
        ),
        topics: branded.topics.filter(
          (t) =>
            PUBLIC_SHOWROOM_PROGRAM_ENABLED ||
            (!t.href.includes('/help/dealers') &&
              !t.href.includes('/avtosalonlar') &&
              t.href !== '/dealers' &&
              !t.href.startsWith('/dealers/')),
        ),
      };
    case 'faq':
      return {
        ...branded,
        categories: branded.categories.map((cat) => ({
          ...cat,
          items: cat.items.filter((item) => {
            if (!PUBLIC_SHOWROOM_PROGRAM_ENABLED && item.id === 'verification') return false;
            return !isPausedMarketingCopy(item.question + ' ' + item.answer);
          }),
        })),
      };
    case 'legal':
      return {
        ...branded,
        sections: filterLegalSections(branded.sections),
      };
    default:
      return branded;
  }
}
