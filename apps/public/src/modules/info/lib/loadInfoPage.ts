import type { InfoPageContent, InfoPageId } from '@cars/shared/info';
import { sanitizePublicInfoContent } from '@cars/shared/info';
import type { Locale } from '@cars/shared/i18n';
import { getLocale } from '@/shared/i18n/getLocale';
import { fetchInfoPageContent } from './fetchContent';

export async function loadInfoPage(pageId: InfoPageId): Promise<{
  locale: Locale;
  content: InfoPageContent;
}> {
  const locale = await getLocale();
  const content = sanitizePublicInfoContent(await fetchInfoPageContent(locale, pageId));
  return { locale, content };
}
