// 파주시 문화관광포털 「이달의 문화행사」 (tour.paju.go.kr) 수집
// 파주시가 직접 모으는 행사 목록이라 범위가 가장 넓다. 목록에 기간·장소·비용이 다 있어서 상세 페이지는 열지 않는다.
import * as cheerio from 'cheerio';
import { fetchText, toYMD, cleanTitle, sleep } from '../lib/util.mjs';

const BASE = 'https://tour.paju.go.kr/user/link/cultural/';
const PER_PAGE = 50;
const MAX_PAGES = 2; // 등록 최신순 100건이면 진행 중인 행사는 충분히 들어온다

// 포털 분류 코드 → 사이트 분류
const KIND = { 1001: '축제', 1002: '행사', 1003: '전시', 1004: '공연', 1005: '교육·체험', 1006: '행사' };

function parse(html) {
  const $ = cheerio.load(html);
  const out = [];
  $('ul.event_list > li').each((_, li) => {
    const a = $(li).find('a.thumbnail_area');
    const sn = a.attr('onclick')?.match(/jsCulturalView\((\d+)\)/)?.[1];
    if (!sn) return;
    const tit = a.find('.titl');
    const code = tit.find('em').attr('class')?.match(/tit_cate_(\d+)/)?.[1];
    tit.find('em').remove();
    const info = {};
    $(li).find('.list-info em').each((_, em) => {
      const key = $(em).find('strong').text().replace(/[:\s]/g, '');
      $(em).find('strong').remove();
      info[key] = $(em).text().replace(/\s+/g, ' ').trim();
    });
    const [start, end] = (info['행사'] || '').split('~').map(toYMD);
    out.push({
      id: `pajutour-${sn}`,
      source: 'pajutour',
      sourceName: '파주시 문화관광포털',
      title: cleanTitle(tit.text()),
      kind: KIND[code] ?? '행사',
      start: start ?? null,
      end: end ?? start ?? null,
      place: info['장소'] || '',
      fee: info['비용'] || undefined,
      host: '',
      url: `${BASE}BD_selectCulturalView.do?cultMstSn=${sn}`,
    });
  });
  return out;
}

export async function collect() {
  const items = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const html = await fetchText(`${BASE}BD_selectCulturalList.do?q_currPage=${page}&q_rowPerPage=${PER_PAGE}`);
    const found = parse(html);
    items.push(...found);
    if (found.length < PER_PAGE) break;
    await sleep(700);
  }
  if (items.length === 0) throw new Error('목록을 하나도 못 읽음 (페이지 구조가 바뀌었을 수 있음)');
  return items;
}
