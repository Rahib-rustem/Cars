import type { InfoPageContent } from '@cars/shared/info';

export type ContentPageStatus = 'DRAFT' | 'PUBLISHED';

export interface ContentPageDto {
  id: number;
  pageId: string;
  locale: string;
  status: ContentPageStatus;
  content: InfoPageContent;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  updatedById: number | null;
  updatedByEmail: string | null;
}

export interface ContentPageRevisionDto {
  id: number;
  contentPageId: number;
  content: InfoPageContent;
  revisionNote: string | null;
  createdAt: string;
  createdById: number | null;
  createdByEmail: string | null;
}

export interface SaveContentPageRequest {
  pageId: string;
  locale: string;
  content: InfoPageContent;
  revisionNote?: string;
}

export interface PlatformSettingDto {
  key: string;
  value: string;
  description: string | null;
  updatedAt: string;
  updatedById: number | null;
  updatedByEmail: string | null;
}

export interface ContentSitemapEntry {
  pageId: string;
  locale: string;
  path: string;
  updatedAt: string;
}
