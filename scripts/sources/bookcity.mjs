// 출판도시문화재단 (www.pajubookcity.org) 행사 수집
// 1) 「행사일정」 달력 데이터(/plan/events): 시작·끝 날짜가 정확하다
// 2) 「올해행사」 목록(/culture/present): 달력에 없는 진행 중 행사를 채운다 (끝나는 날만 있음)
import * as cheerio from 'cheerio';
import { fetchText, toYMD, cleanTitle, guessKind, todayKST, addDays } from '../lib/util.mjs';

const BASE = 'https://www.pajubookcity.org';
const base = { source: 'bookcity', sourceName: '출판도시문화재단', place: '파주출판도시', host: '출판도시문화재단' };

async function calendar(today) {
  const text = await fetchText(`${BASE}/plan/events?start=${addDays(today, -60)}&end=${addDays(today, 180)}`);
  const json = text.slice(0, text.indexOf('<') === -1 ? undefined : text.indexOf('<')).trim(); // 뒤에 꼬리말 HTML이 붙어 온다
  const rows = JSON.parse(json);
  const out = new Map();
  for (const r of rows) {
    const start = toYMD(r.start);
    // 달력용으로 끝나는 날에 하루를 더해 보내므로(종료일 미포함) 하루 뺀다
    const end = /^1970/.test(r.end) ? start : r.end && addDays(toYMD(r.end), -1);
    if (!start || (end ?? start) < today) continue; // 날짜가 깨졌거나 끝난 행사
    out.set(String(r.idx), { start, end: end ?? start, title: cleanTitle(r.title) });
  }
  return out;
}

export async function collect() {
  const today = todayKST();
  const cal = await calendar(today).catch(() => new Map()); // 달력이 실패해도 목록은 읽는다
  const html = await fetchText(`${BASE}/culture/present`);
  const $ = cheerio.load(html);
  const out = new Map();
  $('a.item[href^="/culture/view/"]').each((_, a) => {
    const no = $(a).attr('href').match(/view\/(\d+)/)?.[1];
    const raw = $(a).find('.tit').text().trim();
    if (!no || /^\[(마감|종료)\]/.test(raw)) return;
    const cate = $(a).find('.category').text().trim();
    const c = cal.get(no);
    out.set(no, {
      ...base,
      id: `bookcity-${no}`,
      title: cleanTitle(raw),
      kind: guessKind(`${raw} ${cate}`),
      start: c?.start ?? null, // 달력에 없으면 collect.mjs가 처음 발견한 날로 채운다
      end: c?.end ?? toYMD($(a).find('.date').text()) ?? null,
      url: `${BASE}/culture/view/${no}`,
    });
  });
  for (const [no, c] of cal) {
    if (out.has(no)) continue;
    out.set(no, { ...base, id: `bookcity-${no}`, title: c.title, kind: guessKind(c.title), start: c.start, end: c.end, url: `${BASE}/culture/view/${no}` });
  }
  return [...out.values()];
}
