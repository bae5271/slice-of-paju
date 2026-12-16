// 파주시도서관 18곳 (lib.paju.go.kr) 수집
// - collect(): 도서관별 「프로그램안내/신청」 목록 → 행사(events.json)
// - collectNotices(): 도서관별 「공지사항」 목록 → 새 소식(news.json)
// 도서관 목록과 주소는 data/agencies.json 의 type: "library" 항목에서 읽는다.
import fs from 'node:fs/promises';
import * as cheerio from 'cheerio';
import { fetchText, toYMD, cleanTitle, sleep } from '../lib/util.mjs';

const MAX_PAGES = 2;

export async function libraries() {
  const { agencies } = JSON.parse(await fs.readFile(new URL('../../data/agencies.json', import.meta.url), 'utf8'));
  return agencies.filter((a) => a.type === 'library');
}

const detailUrl = (listUrl, kind, idx) =>
  kind === 'lecture'
    ? listUrl.replace('lectureList.do', `lectureDetail.do?lectureIdx=${idx}`)
    : listUrl.replace('bbsPostList.do', `bbsPostDetail.do?postIdx=${idx}`);

function parseLectures(html, lib) {
  const $ = cheerio.load(html);
  const out = [];
  $('tbody tr').each((_, tr) => {
    const td = $(tr).find('td');
    const a = $(tr).find('td.title a');
    const idx = a.attr('onclick')?.match(/fnDetail\('(\d+)'\)/)?.[1];
    if (!idx) return;
    const [start, end] = td.eq(3).text().split('~').map(toYMD);
    out.push({
      idx,
      libLabel: td.eq(0).text().trim(), // 「전체」면 여러 도서관 공동 프로그램
      title: cleanTitle(a.text()),
      target: td.eq(2).text().trim(),
      start: start ?? null,
      end: end ?? start ?? null,
      status: td.eq(6).text().trim(),
      url: detailUrl(lib.programs, 'lecture', idx),
    });
  });
  return out;
}

export async function collect() {
  const seen = new Map();
  for (const lib of await libraries()) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const html = await fetchText(`${lib.programs}?currentPageNo=${page}`);
      const rows = parseLectures(html, lib);
      for (const r of rows) {
        if (seen.has(r.idx)) continue;
        const shared = r.libLabel === '전체';
        seen.set(r.idx, {
          id: `library-${r.idx}`,
          source: 'library',
          sourceName: shared ? '파주시도서관' : lib.name.replace('파주시 ', ''),
          title: r.title,
          kind: '교육·체험',
          start: r.start,
          end: r.end,
          place: shared ? '파주시도서관' : lib.name.replace('파주시 ', ''),
          host: lib.name.replace('파주시 ', ''),
          target: r.target || undefined,
          status: r.status || undefined,
          url: r.url,
        });
      }
      if (rows.length === 0 || rows.every((r) => /마감|종료/.test(r.status))) break;
      await sleep(400);
    }
  }
  if (seen.size === 0) throw new Error('프로그램을 하나도 못 읽음');
  return [...seen.values()];
}

export async function collectNotices() {
  const seen = new Map();
  for (const lib of await libraries()) {
    const html = await fetchText(lib.notices);
    const $ = cheerio.load(html);
    $('tbody tr').each((_, tr) => {
      const a = $(tr).find('td.title a');
      const idx = a.attr('onclick')?.match(/fnDetail\('(\d+)'\)/)?.[1];
      if (!idx || seen.has(idx)) return;
      const title = cleanTitle(a.text());
      const label = $(tr).find('.tblBtn.lib').text().trim();
      const date = $(tr).find('td').toArray().map((t) => $(t).text().trim()).find((t) => /^\d{4}-\d{2}-\d{2}$/.test(t));
      seen.set(idx, {
        id: `libnotice-${idx}`,
        source: 'library',
        agency: label === '전체' ? '파주시도서관' : lib.name.replace('파주시 ', ''),
        title,
        date: toYMD(date),
        url: detailUrl(lib.notices, 'notice', idx),
      });
    });
    await sleep(400);
  }
  return [...seen.values()];
}
