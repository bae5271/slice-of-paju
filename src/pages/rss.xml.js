import { siteUrl, escXml } from '../lib/site.js';
import news from '../data/news.json';
export function GET({ site }) {
  const base = import.meta.env.BASE_URL;
  const items = news.items
    .filter((it) => it.date)
    .slice(0, 50)
    .map(
      (it) => `    <item>
      <title>${escXml(it.title)}</title>
      <link>${escXml(it.url)}</link>
      <guid isPermaLink="false">${escXml(it.id)}</guid>
      <pubDate>${new Date(`${it.date}T09:00:00+09:00`).toUTCString()}</pubDate>
      <source url="${escXml(siteUrl(site, base, 'rss.xml'))}">${escXml(it.agency)}</source>
    </item>`,
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Slice of Paju 파주 새 소식</title>
    <link>${siteUrl(site, base, 'news/')}</link>
    <description>파주시청, 도서관, 헤이리, 출판도시 등 파주 기관의 공지를 매일 모아 알려 드려요.</description>
    <language>ko-KR</language>
    <lastBuildDate>${new Date(`${news.updated}T09:00:00+09:00`).toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
