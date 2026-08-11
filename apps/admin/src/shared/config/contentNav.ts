import type { InfoPageId } from '@cars/shared/info';
import { INFO_PAGE_PATHS } from '@cars/shared/info';

export type ContentNavGroup = 'company' | 'help' | 'legal';

export interface ContentNavItem {
  pageId: InfoPageId;
  to: string;
  labelKey: string;
  group: ContentNavGroup;
  publicPath: string;
}

/** Admin sidebar sub-items under Məzmun — CMS pages only */
export const CONTENT_NAV_ITEMS: ContentNavItem[] = [
  { pageId: 'about', labelKey: 'admin.content.pages.about', group: 'company', to: '/content/about', publicPath: INFO_PAGE_PATHS.about },
  { pageId: 'contact', labelKey: 'admin.content.pages.contact', group: 'company', to: '/content/contact', publicPath: INFO_PAGE_PATHS.contact },
  { pageId: 'faq', labelKey: 'admin.content.pages.faq', group: 'help', to: '/content/faq', publicPath: INFO_PAGE_PATHS.faq },
  { pageId: 'safety', labelKey: 'admin.content.pages.safety', group: 'help', to: '/content/safety', publicPath: INFO_PAGE_PATHS.safety },
  { pageId: 'dealers-help', labelKey: 'admin.content.pages.dealersHelp', group: 'help', to: '/content/dealers-help', publicPath: INFO_PAGE_PATHS['dealers-help'] },
  { pageId: 'importer-help', labelKey: 'admin.content.pages.importerHelp', group: 'help', to: '/content/importer-help', publicPath: INFO_PAGE_PATHS['importer-help'] },
  { pageId: 'terms', labelKey: 'admin.content.pages.terms', group: 'legal', to: '/content/terms', publicPath: INFO_PAGE_PATHS.terms },
  { pageId: 'privacy', labelKey: 'admin.content.pages.privacy', group: 'legal', to: '/content/privacy', publicPath: INFO_PAGE_PATHS.privacy },
  { pageId: 'cookies', labelKey: 'admin.content.pages.cookies', group: 'legal', to: '/content/cookies', publicPath: INFO_PAGE_PATHS.cookies },
  { pageId: 'posting-rules', labelKey: 'admin.content.pages.postingRules', group: 'legal', to: '/content/posting-rules', publicPath: INFO_PAGE_PATHS['posting-rules'] },
  { pageId: 'law', labelKey: 'admin.content.pages.law', group: 'legal', to: '/content/law', publicPath: INFO_PAGE_PATHS.law },
  { pageId: 'order-recommendations', labelKey: 'admin.content.pages.orderRecommendations', group: 'legal', to: '/content/order-recommendations', publicPath: INFO_PAGE_PATHS['order-recommendations'] },
];

export const CONTENT_GROUP_LABELS: Record<ContentNavGroup, string> = {
  company: 'admin.content.groupCompany',
  help: 'admin.content.groupHelp',
  legal: 'admin.content.groupLegal',
};

export function findContentNavItem(pageId: string): ContentNavItem | undefined {
  return CONTENT_NAV_ITEMS.find((item) => item.pageId === pageId);
}

export function isContentAdminPath(path: string): boolean {
  return path === '/content' || path.startsWith('/content/');
}
