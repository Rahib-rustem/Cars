import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { absoluteUrl, blogPostPath, defaultOgImage, hreflangLanguages, withLocale, SITE_NAME } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { BlogPostView } from '@/modules/blog/views/BlogPostView';
import { getAllBlogPosts, getBlogPost } from '@/modules/blog/data/posts';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllBlogPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};

  const locale = await getLocale();
  const path = blogPostPath(post.slug);
  const canonical = absoluteUrl(withLocale(locale, path));
  const og = defaultOgImage(post.title);

  return {
    title: post.title,
    description: post.description,
    alternates: { canonical, languages: hreflangLanguages(path) },
    robots: { index: true, follow: true },
    openGraph: {
      siteName: SITE_NAME,
      type: 'article',
      title: post.title,
      description: post.description,
      url: canonical,
      images: [og],
      publishedTime: post.publishedAt,
    },
    twitter: { card: 'summary_large_image', title: post.title, description: post.description, images: [og.url] },
  };
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  return <BlogPostView post={post} />;
}
