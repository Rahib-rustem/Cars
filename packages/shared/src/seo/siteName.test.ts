import { describe, expect, it } from 'vitest';
import { blogSchema, organizationId, organizationSchema, webPageSchema, websiteId, websiteSchema } from './structured-data';
import { getSiteUrl, SITE_ALTERNATE_NAME, SITE_NAME } from './site';

// Google showed «avtoline.az» instead of «Avtoline» above results (2026-11-17). The site name
// comes from the homepage WebSite schema, og:site_name and the home title agreeing.
describe('site name structured data', () => {
  it('WebSite names the site, its alternate name and the homepage url (same as the canonical)', () => {
    const site = websiteSchema();
    expect(site['@type']).toBe('WebSite');
    expect(site.name).toBe(SITE_NAME);
    expect(site.alternateName).toBe(SITE_ALTERNATE_NAME);
    expect(site.url).toBe(getSiteUrl());
    expect(site.url.endsWith('/')).toBe(false);
  });

  it('WebSite and Organization are one entity graph: linked by @id, no retired SearchAction', () => {
    const site = websiteSchema() as Record<string, unknown>;
    const org = organizationSchema() as Record<string, unknown>;
    expect(org['@id']).toBe(`${getSiteUrl()}/#organization`);
    expect(site['@id']).toBe(`${getSiteUrl()}/#website`);
    expect(site.publisher).toEqual({ '@id': organizationId() });
    expect(site).not.toHaveProperty('potentialAction');
  });

  it('Organization logo is the square logo, not the 1200×630 share image', () => {
    const org = organizationSchema() as Record<string, unknown>;
    expect(org.name).toBe(SITE_NAME);
    expect(org.logo).toBe(`${getSiteUrl()}/logo-512x512.png`);
  });

  it('info page WebPage carries its own url, language and the site it belongs to', () => {
    const page = webPageSchema({ name: 'Haqqımızda', path: '/en/haqqimizda', locale: 'en', type: 'AboutPage' });
    expect(page['@type']).toBe('AboutPage');
    expect(page.url).toBe(`${getSiteUrl()}/en/haqqimizda`);
    expect(page.inLanguage).toBe('en');
    expect(page.isPartOf).toEqual({ '@id': websiteId() });
    expect('description' in page).toBe(false);
  });

  it('/bloq is a Blog listing each post with its own url and date', () => {
    const blog = blogSchema({
      name: 'Bloq',
      path: '/bloq',
      locale: 'az',
      posts: [{ title: 'VIN kodu', description: 'd', path: '/bloq/vin', publishedAt: '2026-08-06' }],
    }) as Record<string, any>;
    expect(blog['@type']).toBe('Blog');
    expect(blog.url).toBe(`${getSiteUrl()}/bloq`);
    expect(blog.blogPost).toEqual([
      {
        '@type': 'BlogPosting',
        headline: 'VIN kodu',
        description: 'd',
        url: `${getSiteUrl()}/bloq/vin`,
        datePublished: '2026-08-06',
      },
    ]);
  });
});
