import { siteUrl } from '../lib/site.js';
export function GET({ site }) {
  const lines = ['User-agent: *', 'Allow: /', '', `Sitemap: ${siteUrl(site, import.meta.env.BASE_URL, 'sitemap.xml')}`, ''];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
