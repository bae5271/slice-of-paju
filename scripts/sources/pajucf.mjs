// 파주문화재단 (www.pajucf.or.kr) 문화사업·공연·전시·축제 목록 수집
// 목록 페이지에 제목, 장소, 기간, 상태가 모두 있어서 상세 페이지는 열지 않는다.
import * as cheerio from 'cheerio';
import { fetchText, toYMD, guessKind, cleanTitle, sleep } from '../lib/util.mjs';

const BASE = 'https://www.pajucf.or.kr/business/';
const BOARDS = [
  { path: '01.php', kind: null, label: '문화사업' },
  { path: '02_1.php', kind: '공연', label: '공연' },
  { path: '02_2.php', kind: '전시', label: '전시' },
  { path: '02_3.php', kind: '축제', label: '축제' },
];
const MAX_PAGES = 3;

function parseList(html, board) {
  const $ = cheerio.load(html);
  const out = [];
  $('ul.main_business > li').each((_, li) => {
    const a = $(li).find('a').first();
    const href = a.attr('href') || '';
    const no = href.match(/no=(\d+)/)?.[1];
    if (!no) return;
    const rawTitle = $(li).find('p.txt').first().text().trim();
    const meta = $(li).find('p.txt_c').map((_, p) => $(p).text().trim()).get();
    const [place = '', period = ''] = meta;
    const [start, end] = period.split('~').map(toYMD);
    const tags = $(li).find('span.status').map((_, s) => $(s).text().trim()).get();
    if (/^\[?안내\]?/.test(rawTitle) || rawTitle.includes('[안내]')) return; // 이용 안내 글 제외
    out.push({
      id: `pajucf-${board.path.replace('.php', '')}-${no}`,
      source: 'pajucf',
      sourceName: '파주문화재단',
      title: cleanTitle(rawTitle),
      kind: board.kind ?? guessKind(`${rawTitle} ${tags.join(' ')}`),
      start: start ?? null,
      end: end ?? start ?? null,
      place: place.replace(/\s+/g, ' '),
      host: tags.includes('대관') ? '대관 공연' : '파주문화재단',
      url: new URL(href.replace(/&page=\d+/, ''), BASE).href,
      ended: tags.includes('종료'),
    });
  });
  return out;
}

export async function collect() {
  const items = [];
  for (const board of BOARDS) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const html = await fetchText(`${BASE}${board.path}?page=${page}`);
      const found = parseList(html, board);
      items.push(...found);
      // 한 페이지가 전부 종료된 글이면 더 오래된 페이지는 볼 필요가 없다
      if (found.length === 0 || found.every((x) => x.ended)) break;
      await sleep(500);
    }
  }
  return items.filter((x) => !x.ended).map(({ ended, ...x }) => x);
}
