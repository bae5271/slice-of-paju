import { siteUrl } from '../lib/site.js';
import news from '../data/news.json';
const PAGES = ['', 'news/', 'contact/'];
export function GET({ site }) {
  const base = import.meta.env.BASE_URL;
  const rows = PAGES.map(
    (p) => `  <url><loc>${siteUrl(site, base, p)}</loc><lastmod>${news.updated}</lastmod></url>`,
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
