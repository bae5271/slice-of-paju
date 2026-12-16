// 공통 도구: 날짜 처리, 요청, 분류

export const UA = 'Mozilla/5.0 (compatible; event-collector/0.1)';

/** 한국 시간 기준 오늘 날짜 (YYYY-MM-DD) */
export function todayKST(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
}

export function addDays(ymd, n) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 'YYYYMMDD', 'YYYY.MM.DD', 'YYYY-MM-DD(요일)' 등을 'YYYY-MM-DD'로 */
export function toYMD(s) {
  if (!s) return null;
  const m = String(s).match(/(\d{4})\D?(\d{1,2})\D?(\d{1,2})/);
  if (!m) return null;
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

export function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400e3);
}

/** encoding: 'euc-kr' 처럼 UTF-8이 아닌 옛 사이트용 */
/** body 를 주면 POST(폼 전송)로, json 을 주면 POST(JSON)로 보낸다 */
export async function fetchText(url, { retries = 2, encoding, body, json } = {}) {
  if (json) body = JSON.stringify(json);
  const type = json ? 'application/json' : 'application/x-www-form-urlencoded';
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, ...(body ? { 'Content-Type': type } : {}) },
        ...(body ? { method: 'POST', body } : {}),
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      if (!encoding) return await res.text();
      return new TextDecoder(encoding).decode(await res.arrayBuffer());
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
    }
  }
  throw lastErr;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 화면에 쓰는 분류: 공연, 전시, 축제, 교육·체험, 행사 */
export function guessKind(text = '') {
  if (/축제|페스티벌|festival/i.test(text)) return '축제';
  if (/전시|展|갤러리|아트페어/.test(text)) return '전시';
  if (/교육|강좌|강의|클래스|체험|워크숍|모집|아카데미|학당/.test(text)) return '교육·체험';
  if (/공연|콘서트|음악회|연주|뮤지컬|연극|오페라|국악|무용|마술|쇼케이스|오케스트라/.test(text)) return '공연';
  return '행사';
}

/** '[대관]', '[기획]' 같은 머리말을 뗀 제목 */
export function cleanTitle(t = '') {
  return t.replace(/\s+/g, ' ').replace(/^(\s*\[[^\]]{1,12}\]\s*)+/, '').trim();
}
