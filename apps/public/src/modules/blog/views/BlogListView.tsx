'use client';

import Link from 'next/link';
import { formatShortDate } from '@cars/shared';
import { blogPostPath, PATH_BLOG } from '@cars/shared/seo';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { StaticPageShell } from '@/modules/info/components/StaticPageShell';
import type { BlogPost } from '../data/types';

export function BlogListView({ posts }: { posts: BlogPost[] }) {
  const { t, locale } = useI18n();

  return (
    <StaticPageShell pagePath={PATH_BLOG} title={t('blog.title')} subtitle={t('blog.subtitle')}>
      <ul className="flex flex-col gap-4">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link
              href={localizeHref(locale, blogPostPath(post.slug))}
              className="block rounded-xl border border-gray-100 bg-white p-5 transition-colors hover:border-primary-200"
            >
              <p className="text-xs text-gray-400">{formatShortDate(post.publishedAt)}</p>
              <h2 className="mt-1 font-semibold text-gray-900">{post.title}</h2>
              <p className="mt-1.5 text-sm text-gray-600">{post.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </StaticPageShell>
  );
}
