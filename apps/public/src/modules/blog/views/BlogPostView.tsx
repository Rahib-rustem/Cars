'use client';

import { formatShortDate } from '@cars/shared';
import { articleSchema, blogPostPath, PATH_BLOG } from '@cars/shared/seo';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { StaticPageShell } from '@/modules/info/components/StaticPageShell';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { BlogBody } from '../components/BlogBody';
import type { BlogPost } from '../data/types';

export function BlogPostView({ post }: { post: BlogPost }) {
  const { t, locale } = useI18n();

  return (
    <>
      <JsonLd
        data={articleSchema({
          title: post.title,
          description: post.description,
          path: blogPostPath(post.slug),
          publishedAt: post.publishedAt,
        })}
      />
      <StaticPageShell
        title={post.title}
        breadcrumbs={[
          { label: t('nav.home'), href: localizeHref(locale, '/') },
          { label: t('blog.title'), href: localizeHref(locale, PATH_BLOG) },
          { label: post.title, href: localizeHref(locale, blogPostPath(post.slug)) },
        ]}
      >
        <p className="text-xs text-gray-400">{formatShortDate(post.publishedAt)}</p>
        <div className="mt-4">
          <BlogBody blocks={post.body} />
        </div>
      </StaticPageShell>
    </>
  );
}
