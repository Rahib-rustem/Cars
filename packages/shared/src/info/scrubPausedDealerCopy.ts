import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '../product/flags';

/**
 * Strict public lexicon scrub while the showroom / dealer program is paused.
 * Rewrites diler/dealer/дилер in user-visible strings so short mentions like
 * «dilerlər» cannot leak (paragraph filters alone were not enough).
 *
 * Car-interior "salon" photo tips are left alone.
 */
export function scrubPausedDealerCopy(text: string): string {
  if (PUBLIC_SHOWROOM_PROGRAM_ENABLED || !text) return text;
  if (isCarInteriorSalonCopy(text) && !/diler|dealer|дилер/i.test(text)) {
    return text;
  }

  return text
    // Showroom-program marketing leftovers (not car-interior "salon")
    .replace(/,?\s*və real salonların doğrulanması/gi, '')
    .replace(/,? and verified showrooms?/gi, '')
    .replace(/,? и проверенные салоны/gi, '')
    .replace(/doğrulanmış salonlar,?\s*/gi, '')
    .replace(/verified showrooms?,?\s*/gi, '')
    .replace(/проверенные салоны,?\s*/gi, '')
    .replace(/salon doğrulaması ilə /gi, '')
    .replace(/seller verification /gi, '')
    .replace(/верификация продавцов /gi, '')
    .replace(/rəsmi salonlar/gi, 'satıcılar')
    // AZ — longer forms first (avoid JS \b — ə/ı break ASCII word boundaries)
    .replace(/Satıcılar və dilerlər/gi, 'Satıcılar')
    .replace(/satıcılar və dilerlər/gi, 'satıcılar')
    .replace(/Dilerlər və salonlar/gi, 'Satıcılar')
    .replace(/Diler və salon bələdçisi/gi, 'Biznes bələdçisi')
    .replace(/diler qeydiyyatı/gi, 'biznes qeydiyyatı')
    .replace(/Diler sualları/gi, 'Biznes sualları')
    .replace(/Diler səviyyələri/gi, 'Biznes səviyyələri')
    .replace(/Diler doğrulaması/gi, 'Biznes dəstəyi')
    .replace(/Diler doğulaması/gi, 'Biznes dəstəyi')
    .replace(/Adi diler/gi, 'Adi satıcı')
    .replace(/adi diler/gi, 'adi satıcı')
    .replace(/və ya diler/gi, 'və ya biznes hesabı')
    .replace(/dilerlər/gi, 'biznes hesabları')
    .replace(/diler/gi, 'satıcı')
    // EN
    .replace(/For sellers & dealers/gi, 'For sellers')
    .replace(/sellers?\s*&\s*dealers/gi, 'sellers')
    .replace(/Dealers and salons/gi, 'Sellers')
    .replace(/Dealer & salon guide/gi, 'Business guide')
    .replace(/Dealer Guide/gi, 'Business Guide')
    .replace(/Dealer registration/gi, 'Business registration')
    .replace(/Dealer questions/gi, 'Business questions')
    .replace(/Dealer tiers/gi, 'Account tiers')
    .replace(/Dealer verification/gi, 'Business support')
    .replace(/Regular dealer/gi, 'Regular seller')
    .replace(/regular dealer/gi, 'regular seller')
    .replace(/or dealer/gi, 'or business account')
    .replace(/\(dealers\)/gi, '(business accounts)')
    .replace(/;\s*dealers/gi, '; business accounts')
    .replace(/dealers/gi, 'business accounts')
    .replace(/dealer/gi, 'seller')
    // RU
    .replace(/Для продавцов и дилеров/gi, 'Для продавцов')
    .replace(/продавцов и дилеров/gi, 'продавцов')
    .replace(/Руководство дилера и салона/gi, 'Бизнес-руководство')
    .replace(/Руководство дилера/gi, 'Бизнес-руководство')
    .replace(/верификац(ия|ии) дилеров/gi, 'проверка бизнеса')
    .replace(/Обычный дилер/gi, 'Обычный продавец')
    .replace(/обычный дилер/gi, 'обычный продавец')
    .replace(/или дилер/gi, 'или бизнес-аккаунт')
    .replace(/\(дилеры\)/gi, '(бизнес-аккаунты)')
    .replace(/;\s*дилеры/gi, '; бизнес-аккаунты')
    .replace(/дилеров/gi, 'продавцов')
    .replace(/дилерам/gi, 'продавцам')
    .replace(/дилеры/gi, 'бизнес-аккаунты')
    .replace(/дилер/gi, 'продавец')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** True when public copy still contains dealer/diler lexicon (strict gate). */
export function containsPausedDealerLexicon(text: string): boolean {
  if (!text || PUBLIC_SHOWROOM_PROGRAM_ENABLED) return false;
  if (isCarInteriorSalonCopy(text) && !/diler|dealer|дилер/i.test(text)) {
    return false;
  }
  return /diler|dealer|дилер|dealers@/i.test(text);
}

function isCarInteriorSalonCopy(text: string): boolean {
  return /ön.*salon|salonun ön|salonu və|салон \(кроме|салон\)|interior|cabin|передн.*салон|salon şək|salon fot|фото.*салон|салон необязат/i.test(
    text,
  );
}

/** Walk a JSON tree and scrub string values only (never keys / ids / hrefs). */
export function scrubPausedDealerTree<T>(value: T): T {
  if (PUBLIC_SHOWROOM_PROGRAM_ENABLED) return value;
  return walk(value) as T;
}

function walk(value: unknown): unknown {
  if (typeof value === 'string') {
    // Keep routes / technical ids intact
    if (
      value.startsWith('/') ||
      value.startsWith('http') ||
      value === 'dealers-help' ||
      value === 'dealer' ||
      value === 'dealers'
    ) {
      return value;
    }
    // Scrub dealer lexicon even inside mailto / mixed email lines
    if (/dealers@/i.test(value)) {
      return scrubPausedDealerCopy(
        value.replace(/dealers@[a-z0-9.-]+/gi, 'support.avtoline@gmail.com'),
      );
    }
    if (value.startsWith('mailto:') || (value.includes('@') && !/diler|dealer|дилер/i.test(value))) {
      return value;
    }
    return scrubPausedDealerCopy(value);
  }
  if (Array.isArray(value)) return value.map(walk);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = walk(v);
    }
    return out;
  }
  return value;
}
