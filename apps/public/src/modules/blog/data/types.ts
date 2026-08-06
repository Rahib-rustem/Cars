export type BlogBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'list'; items: string[] };

export interface BlogPost {
  slug: string;
  /** SEO <title> and H1 */
  title: string;
  /** Meta description + list-page excerpt */
  description: string;
  /** ISO date, e.g. '2026-08-06' */
  publishedAt: string;
  body: BlogBlock[];
}
