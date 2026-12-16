// 화면을 스크립트로 그리는 사이트들. 화면 대신 그 사이트가 쓰는 데이터 주소를 바로 읽는다.
import { fetchText, todayKST, cleanTitle } from '../lib/util.mjs';

const ymd = (d) => todayKST(new Date(d));
const json = async (url, opt) => JSON.parse(await fetchText(url, opt));

/** 파주시체육회 공지 (대회·행사 안내) */
export async function pajusports() {
  const d = await json('https://paju-sc-back.friendsdev.link/post/get_posts', { body: 'board_id=notice&page=1&limit=15' });
  return d.contents.map((x) => ({
    id: `pajusports-${x.id}`, source: 'pajusports', agency: '파주시체육회',
    title: cleanTitle(x.title), date: ymd(x.created_at * 1000),
    url: `https://pajusports.co.kr/notice/notice/${x.id}`,
  }));
}

/** 파주시티투어 공지 (페이지 안에 들어 있는 데이터) */
export async function pjcitytour() {
  const html = await fetchText('https://www.pjcitytour.kr/support/notice');
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('파주시티투어: 페이지 데이터가 없음 (구조가 바뀌었을 수 있음)');
  const list = JSON.parse(m[1]).props.pageProps.noticeList.noticeList;
  return list.map((x) => ({
    id: `pjcitytour-${x.id}`, source: 'pjcitytour', agency: '파주시티투어',
    title: cleanTitle(x.title.replace(/^[\p{Extended_Pictographic}\s]+/u, '')),
    date: x.created_time.slice(0, 10),
    url: `https://www.pjcitytour.kr/support/notice/${x.id}`,
  }));
}

/** 파주파킹(공영주차장) 공지 */
export async function parking() {
  const d = await json('https://parking.paju.go.kr/api/board/notice/list?searchCondition=1&searchKeyword=&bbsCd=notice&recordCountPerPage=15&firstIndex=0');
  return d.boardList.map((x) => ({
    id: `parking-${x.atclId}`, source: 'parking', agency: '파주파킹',
    title: cleanTitle(x.title.replace(/^\(공지\)\s*/, '')), date: ymd(x.regDttm),
    url: 'https://parking.paju.go.kr/noticelist', // 글마다 주소가 따로 없음
  }));
}

// 국립민속박물관 파주: 누리집 화면이 쓰는 데이터 주소(/paju/api/...)
const NFM = 'https://www.nfm.go.kr/paju';
export const nfmList = async (path, size = 15) =>
  JSON.parse(await fetchText(`${NFM}/api/${path}`, { json: { size, page: 1, sort: 'reg_date desc' } })).data.list;
const unescape = (t = '') => {
  for (let i = 0; i < 2; i++) t = t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&middot;/g, '·');
  return t;
};
export const nfmTitle = (t) => cleanTitle(unescape(t).replace(/^\[국립민속박물관 파주\]\s*/, ''));

/** 국립민속박물관 파주 새소식 */
export async function nfmPaju() {
  return (await nfmList('news/new/list')).map((x) => ({
    id: `nfm-paju-${x.museum_bbs_idx}`, source: 'nfm-paju', agency: '국립민속박물관 파주',
    title: nfmTitle(x.museum_bbs_title), date: x.reg_date,
    url: `${NFM}/news/new/${x.museum_bbs_idx}`,
  }));
}
