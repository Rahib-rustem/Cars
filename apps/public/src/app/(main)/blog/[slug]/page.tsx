import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { absoluteUrl, blogPostPath, defaultOgImage, SITE_NAME } from '@cars/shared/seo';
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

  // Posts are written in Azerbaijani only. /en/bloq/… and /ru/bloq/… serve the same AZ text, so
  // they point at the AZ URL and no en/ru alternate is claimed (until 2026-11-17 all three were
  // declared alternates and listed in the sitemap — one text on three URLs).
  const canonical = absoluteUrl(blogPostPath(post.slug));
  const og = defaultOgImage(post.title);

  return {
    title: post.title,
    description: post.description,
    alternates: { canonical, languages: { az: canonical, 'x-default': canonical } },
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
