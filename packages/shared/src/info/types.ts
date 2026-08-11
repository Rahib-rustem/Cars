import type { Locale } from '../i18n';

export type InfoPageId =
  | 'about'
  | 'contact'
  | 'faq'
  | 'terms'
  | 'privacy'
  | 'cookies'
  | 'safety'
  | 'posting-rules'
  | 'dealers-help'
  | 'importer-help'
  | 'law'
  | 'order-recommendations';

export interface InfoPageMeta {
  title: string;
  description: string;
}

export interface InfoPageHero {
  title: string;
  subtitle?: string;
  lastUpdated?: string;
}

export interface LegalSection {
  id: string;
  title: string;
  /** #### ÜMUMİ QAYDALAR kimi bölmə başlığı */
  variant?: 'group' | 'section';
  paragraphs: string[];
  bullets?: string[];
}

export interface ExternalLinkItem {
  label: string;
  href: string;
  description?: string;
}

export interface LawPageContent {
  type: 'law';
  meta: InfoPageMeta;
  hero: InfoPageHero;
  links: ExternalLinkItem[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface FaqCategory {
  id: string;
  title: string;
  items: FaqItem[];
}

export interface ContactChannel {
  id: string;
  label: string;
  value: string;
  href?: string;
  hint?: string;
}

export interface ValueCard {
  title: string;
  description: string;
}

export interface AboutPageContent {
  type: 'about';
  meta: InfoPageMeta;
  hero: InfoPageHero;
  mission: { title: string; paragraphs: string[] };
  values: ValueCard[];
}

export interface ContactPageContent {
  type: 'contact';
  meta: InfoPageMeta;
  hero: InfoPageHero;
  channels: ContactChannel[];
  topicsTitle: string;
  topics: { label: string; href: string }[];
  responseNote: string;
}

export interface FaqPageContent {
  type: 'faq';
  meta: InfoPageMeta;
  hero: InfoPageHero;
  categories: FaqCategory[];
}

export interface LegalPageContent {
  type: 'legal';
  meta: InfoPageMeta;
  hero: InfoPageHero;
  sections: LegalSection[];
  footnotes?: string[];
}

export type InfoPageContent =
  | AboutPageContent
  | ContactPageContent
  | FaqPageContent
  | LegalPageContent
  | LawPageContent;

export type InfoPageContentMap = Record<InfoPageId, InfoPageContent>;

export type LocaleContentMap = Record<Locale, InfoPageContentMap>;
