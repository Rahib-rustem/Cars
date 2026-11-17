import { describe, expect, it, vi } from 'vitest';
import type { SitemapData } from '@cars/types';

vi.mock('@/shared/libs/api/server', () => ({ CACHE_TAGS: {}, serverApiGet: vi.fn() }));

import { getAllBlogPosts } from '@/modules/blog/data/posts';
import { pagesSitemapEntries } from './loadSitemapData';

// Seen on prod 2026-11-17: no listings → home and /elanlar carried the request time as lastmod,
// /bloq, its posts and /avtosalonlar were in no sitemap at all.
const info = [
  { loc: 'https://avtoline.az/haqqimizda', lastModified: new Date('2026-07-27T15:06:23Z') },
  { loc: 'https://avtoline.az/elaqe', lastModified: new Date('2026-08-01T10:00:00Z') },
];
const paths = (entries: { loc: string }[]) => entries.map((e) => new URL(e.loc).pathname);
const at = (entries: { loc: string; lastModified?: unknown }[], path: string) =>
  entries.find((e) => new URL(e.loc).pathname === path);

describe('pages sitemap', () => {
  it('without listings, home and /elanlar take the newest info page date — never the request time', () => {
    const entries = pagesSitemapEntries(info, null, null);
    expect(at(entries, '/')?.lastModified).toEqual(new Date('2026-08-01T10:00:00Z'));
    expect(at(entries, '/elanlar')?.lastModified).toEqual(new Date('2026-08-01T10:00:00Z'));
  });

  it('with listings, home follows the newest listing', () => {
    const newest = new Date('2026-11-16T09:00:00Z');
    expect(at(pagesSitemapEntries(info, newest, null), '/')?.lastModified).toEqual(newest);
  });

  it('nothing to go by → a fixed date, the same on every request', () => {
    const a = at(pagesSitemapEntries([], null, null), '/')?.lastModified;
    const b = at(pagesSitemapEntries([], null, null), '/')?.lastModified;
    expect(a).toEqual(b);
    expect(a).toBeInstanceOf(Date);
  });

  it('lists /bloq in az/en/ru and every post at its AZ URL only, dated by publication', () => {
    const entries = pagesSitemapEntries(info, null, null);
    const posts = getAllBlogPosts();
    expect(paths(entries)).toEqual(expect.arrayContaining(['/bloq', '/en/bloq', '/ru/bloq']));
    for (const post of posts) {
      const entry = at(entries, `/bloq/${post.slug}`);
      expect(entry?.lastModified).toEqual(new Date(post.publishedAt));
      // the posts are Azerbaijani-only: an en/ru URL would list the same text again
      expect(paths(entries)).not.toContain(`/en/bloq/${post.slug}`);
      expect(paths(entries)).not.toContain(`/ru/bloq/${post.slug}`);
    }
    expect(at(entries, '/bloq')?.lastModified).toEqual(new Date(posts[0].publishedAt));
  });

  it('lists /avtosalonlar only while a salon is live, dated by the newest salon', () => {
    expect(paths(pagesSitemapEntries(info, null, null))).not.toContain('/avtosalonlar');
    const data = {
      cars: [],
      dealers: [
        { path: '/avtosalonlar/baku-motors', lastModified: '2026-11-04T10:00:00Z' },
        { path: '/avtosalonlar/baku-motors/toyota', lastModified: '2026-11-05T10:00:00Z' },
      ],
    } as unknown as SitemapData;
    const entry = at(pagesSitemapEntries(info, null, data), '/avtosalonlar');
    expect(entry).toBeDefined();
    expect(new Date(entry!.lastModified as string)).toEqual(new Date('2026-11-05T10:00:00Z'));
    expect(paths(pagesSitemapEntries(info, null, data)).filter((p) => p.endsWith('/avtosalonlar'))).toEqual([
      '/avtosalonlar',
    ]);
  });
});
