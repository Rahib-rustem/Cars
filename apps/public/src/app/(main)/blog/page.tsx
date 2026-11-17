import type { Metadata } from 'next';
import { absoluteUrl, defaultOgImage, hreflangLanguages, PATH_BLOG, withLocale, SITE_NAME } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { BlogListView } from '@/modules/blog/views/BlogListView';
import { getAllBlogPosts } from '@/modules/blog/data/posts';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getServerT(locale);
  const title = t('blog.title');
  const description = t('blog.subtitle');
  const canonical = absoluteUrl(withLocale(locale, PATH_BLOG));
  const og = defaultOgImage(title);

  return {
    title,
    description,
    alternates: { canonical, languages: hreflangLanguages(PATH_BLOG) },
    robots: { index: true, follow: true },
    openGraph: { siteName: SITE_NAME, title, description, url: canonical, images: [og] },
    twitter: { card: 'summary_large_image', title, description, images: [og.url] },
  };
}

export default function Page() {
  return <BlogListView posts={getAllBlogPosts()} />;
}
