// 기관 새 소식(news.json)을 화면에 맞게 묶는다
import agencies from '../../data/agencies.json';
import { dow } from './events.js';

const groupOf = Object.fromEntries(agencies.agencies.map((a) => [a.id, a.group]));
export const GROUPS = ['시청·시 기관', '문화·예술', '책·출판', '관광지', '아이·가족', '도서관'];

export function newsGroup(item) {
  if (item.source === 'library') return '도서관';
  return groupOf[item.source] ?? '시청·시 기관';
}

export const formatDay = (ymd) => `${Number(ymd.slice(5, 7))}.${Number(ymd.slice(8, 10))}(${dow(ymd)})`;

/** 날짜별로 묶는다. 날짜를 못 읽은 글은 맨 뒤 한 묶음 */
export function byDay(items) {
  const days = new Map();
  const undated = [];
  for (const it of items) {
    if (!it.date) { undated.push(it); continue; }
    if (!days.has(it.date)) days.set(it.date, []);
    days.get(it.date).push(it);
  }
  return {
    days: [...days].sort((a, b) => b[0].localeCompare(a[0])).map(([date, list]) => ({ date, list })),
    undated,
  };
}
