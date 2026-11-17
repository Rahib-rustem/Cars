'use client';

import Link from 'next/link';
import { formatShortDate } from '@cars/shared';
import { blogPostPath, blogSchema, PATH_BLOG } from '@cars/shared/seo';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { StaticPageShell } from '@/modules/info/components/StaticPageShell';
import type { BlogPost } from '../data/types';

export function BlogListView({ posts }: { posts: BlogPost[] }) {
  const { t, locale } = useI18n();

  return (
    <>
      <JsonLd
        data={blogSchema({
          name: t('blog.title'),
          description: t('blog.subtitle'),
          path: localizeHref(locale, PATH_BLOG),
          locale,
          posts: posts.map((post) => ({
            title: post.title,
            description: post.description,
            path: blogPostPath(post.slug),
            publishedAt: post.publishedAt,
          })),
        })}
      />
      <StaticPageShell
        title={t('blog.title')}
        subtitle={t('blog.subtitle')}
        breadcrumbs={[
          { label: t('nav.home'), href: localizeHref(locale, '/') },
          { label: t('blog.title'), href: localizeHref(locale, PATH_BLOG) },
        ]}
      >
        <ul className="flex flex-col gap-4">
          {posts.map((post) => (
            <li key={post.slug}>
              <Link
                // posts exist in Azerbaijani only — link their AZ URL from every locale's list
                href={blogPostPath(post.slug)}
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
    </>
  );
}
