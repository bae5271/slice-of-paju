// 페이지와 블로그 초안이 함께 쓰는 행사 분류 함수
const DAY = ['일', '월', '화', '수', '목', '금', '토'];

export function todayKST(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
}

export function addDays(ymd, n) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const dow = (ymd) => DAY[new Date(`${ymd}T00:00:00Z`).getUTCDay()];

/** 오늘 기준 이번 주말(금~일). 오늘이 주말이면 오늘부터 일요일까지 */
export function weekendRange(today) {
  const d = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0=일
  if (d === 0) return [today, today];
  if (d === 6) return [today, addDays(today, 1)];
  if (d === 5) return [today, addDays(today, 2)];
  return [addDays(today, 5 - d), addDays(today, 7 - d)];
}

/** 60일이 넘게 이어지는 것은 '상시'로 따로 묶는다 */
export const isLongRunning = (e) =>
  (new Date(e.end ?? e.start) - new Date(e.start)) / 86400e3 > 60;

/** 도서관 프로그램 가운데 일주일 넘게 걸친 것(키트 수령·참여자 모집·장기 강좌)은 주말 나들이 글에서 뺀다 */
export const isLongLibrary = (e) =>
  e.source === 'library' && (new Date(e.end ?? e.start) - new Date(e.start)) / 86400e3 >= 7;

/** 참여자 모집·접수 글, 이미 마감된 행사도 주말 나들이 목록에는 넣지 않는다 (다가오는 일정에는 남긴다) */
export const isSignupOrFull = (e) => /모집|\[마감\]|\(마감\)|마감\s*$/.test(e.title);

/** 주말 목록에서 뺄 것: 도서관 장기 프로그램, 모집·마감 글 */
export const notForWeekend = (e) => isLongLibrary(e) || isSignupOrFull(e);

export const overlaps = (e, from, to) => e.start <= to && (e.end ?? e.start) >= from;

export function formatPeriod(e) {
  const f = (s) => `${Number(s.slice(5, 7))}.${Number(s.slice(8, 10))}(${dow(s)})`;
  if (!e.end || e.end === e.start) return f(e.start);
  return `${f(e.start)} ~ ${f(e.end)}`;
}

export function groupEvents(events, today) {
  const visible = events.filter((e) => !e.hidden);
  const [wkFrom, wkTo] = weekendRange(today);
  // 상시 칸은 「언제 가도 좋은 곳」이라 모집 글은 넣지 않는다
  const longRun = visible.filter((e) => isLongRunning(e) && !isSignupOrFull(e));
  const dated = visible.filter((e) => !isLongRunning(e));
  return {
    weekend: { from: wkFrom, to: wkTo, items: dated.filter((e) => overlaps(e, wkFrom, wkTo) && !notForWeekend(e)) },
    dated,
    longRun,
  };
}

export const KINDS = ['공연', '전시', '축제', '교육·체험', '행사'];
