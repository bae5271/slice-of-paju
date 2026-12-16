// 게시판 목록 한 쪽을 읽어 글 목록을 만드는 공통 수집기.
// 사이트마다 게시판 모양은 달라도 「글 링크 + 가까이에 있는 날짜」라는 점은 같다는 데 기댄다.
//
// 설정 (data/agencies.json 의 board 항목)
//   url      목록 주소
//   link     글 링크를 찾는 정규식. 첫 번째 괄호가 글 번호가 된다. 예: "wr_id=(\\d+)"
//   onclick  링크가 onclick 안에 있을 때 true (예: fnView('123'))
//   view     onclick 방식일 때 글 주소 틀. {id} 자리에 글 번호가 들어간다.
//   title    제목이 a 안의 특정 요소에 있을 때 그 선택자 (예: "h3")
//   keep     이 정규식에 맞는 제목만 남긴다 (선택)
//   date     날짜가 들어 있는 요소 선택자. 본문 요약에 다른 날짜가 섞일 때 쓴다 (선택)
//   who      글쓴 곳 이름이 있는 요소 선택자. 결과의 by 로 들어간다 (선택)
//   nodate   목록의 날짜가 게시일이 아닐 때 true (처음 발견한 날로 둔다)
//   encoding 「euc-kr」처럼 옛 사이트 글자 인코딩 (선택)
import * as cheerio from 'cheerio';
import { fetchText, toYMD, cleanTitle } from '../lib/util.mjs';

const DATE = /(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/;
const TAIL_DATE = new RegExp(String.raw`\s*` + DATE.source + String.raw`\s*$`); // 제목 끝에 붙은 게시일

/** 글 링크가 들어 있는 칸들을 가까운 순서로. 다른 글 링크가 섞이는 칸까지 올라가면 멈춘다 */
function ownCells($, a, re, no, board) {
  const cells = [];
  let el = $(a);
  for (let depth = 0; depth < 6; depth++) {
    el = el.parent();
    if (!el.length || el.is('body')) break;
    const others = el.find('a').toArray().some((x) => {
      const m = ($(x).attr(board.onclick ? 'onclick' : 'href') || '').match(re);
      return m && m[1] !== no;
    });
    if (others) break;
    cells.push(el);
  }
  return cells;
}

/**
 * 게시일 찾기. 제목 속 날짜(행사 기간 등)는 게시일이 아니므로 링크 밖 글자에서 먼저 찾고,
 * 없으면 링크 끝에 붙은 날짜(「제목 2026-10-30」 꼴)를 쓴다.
 * date 선택자가 있으면 그 요소만 본다 (날짜 칸이 링크 안에 있는 게시판도 있어 링크 자신부터).
 */
function findDate($, a, cells, board) {
  const own = $(a).text();
  if (board.date) {
    for (const el of [$(a), ...cells]) {
      const m = el.find(board.date).first().text().match(DATE);
      if (m) return toYMD(m[0]);
    }
  }
  for (const el of cells) {
    const m = el.text().replace(own, ' ').match(DATE);
    if (m) return toYMD(m[0]);
  }
  const tail = own.trim().match(TAIL_DATE);
  return tail ? toYMD(tail[0]) : null;
}

export function parseBoard(html, board) {
  const $ = cheerio.load(html);
  const re = new RegExp(board.link);
  const out = new Map();
  let matched = 0;
  $('a').each((_, a) => {
    const attr = board.onclick ? $(a).attr('onclick') : $(a).attr('href');
    const m = attr?.match(re);
    if (!m) return;
    const no = m[1];
    if (out.has(no)) return;
    let title = (board.title ? $(a).find(board.title).first().clone().children('span, i, em').remove().end().text() : $(a).text()).trim()
      || $(a).attr('title') || $(a).find('img').attr('alt') || '';
    title = cleanTitle(title.replace(/\s*(새글|새 글|NEW|new|N)\s*$/, '').replace(TAIL_DATE, ''));
    if (title.length < 4) return; // 「더보기」, 번호 같은 짧은 링크는 건너뛴다
    matched++;
    if (board.keep && !new RegExp(board.keep).test(title)) return;
    const cells = ownCells($, a, re, no, board);
    const date = board.nodate ? null : findDate($, a, cells, board);
    const url = board.onclick
      ? board.view.replace('{id}', no)
      : new URL(attr.replace(/&amp;/g, '&'), board.url).href;
    // who: 글쓴 곳(입주 갤러리 이름 등)이 따로 적힌 게시판
    const who = board.who
      ? [$(a), ...cells].map((el) => el.find(board.who).first().text().trim()).find((t) => t && t !== '관리자')
      : undefined;
    out.set(no, { no, title, date, url, ...(who ? { who } : {}) });
  });
  const rows = [...out.values()];
  rows.matched = matched; // keep 으로 거르기 전 글 수 (0이면 페이지 구조가 바뀐 것)
  return rows;
}

export async function collectBoard(agency, board) {
  const html = await fetchText(board.url, { encoding: board.encoding });
  const rows = parseBoard(html, board);
  if (rows.matched === 0) throw new Error(`${agency.name}: 글을 하나도 못 읽음 (페이지 구조가 바뀌었을 수 있음)`);
  return rows.map((r) => ({
    id: `${agency.id}-${r.no}`,
    source: agency.id,
    agency: agency.name,
    title: r.title,
    ...(r.who ? { by: r.who } : {}),
    date: r.date,
    url: r.url,
  }));
}
