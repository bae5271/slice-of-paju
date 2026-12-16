// 출처마다 제목을 조금씩 다르게 붙인 같은 행사를 알아본다.
// 예: 「2026 제5회 시니어 한국민속춤제전」 = 「제5회 시니어 한국민속춤제전 '좋고 좋소, 에라 좋구나'」
//     「2026 파주필하모닉오케스트라 송년음악회」 = 「2026 파주필하모닉오케스트라와 함께하는 송년 음악회」

export const norm = (t) => t.replace(/[\s\[\]<>＜＞「」『』()（）"'·:,.\-–—!?]/g, '').toLowerCase();

/** 연도·회차·따옴표 부제·'와 함께하는' 같은 꾸밈말을 떼고 행사 이름만 남긴다 */
export function core(title) {
  const t = title
    .replace(/['‘’"“”][^'‘’"“”]*['‘’"“”]/g, ' ') // 따옴표 안 부제
    .replace(/(19|20)\d{2}(년)?/g, ' ')
    .replace(/제?\s*\d+\s*회/g, ' ')
    .replace(/(와|과)?\s*함께\s*하는/g, ' ');
  return norm(t);
}

const bigrams = (s) => {
  const out = new Set();
  for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
  return out;
};

export function similar(a, b) {
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return Math.min(a.length, b.length) >= 4;
  const x = bigrams(a);
  const y = bigrams(b);
  let n = 0;
  for (const g of x) if (y.has(g)) n++;
  return (2 * n) / (x.size + y.size) >= 0.7;
}

// 장소는 앞 단어만 본다: 「운정행복센터 공연장」 = 「운정행복센터 대공연장」
const placeKey = (p = '') => norm(p.split(/\s+/)[0] ?? '');

/** 출처가 다르고, 시작일·종료일이 같고, 장소 앞 단어가 같으며, 행사 이름이 거의 같으면 같은 행사.
 *  같은 출처 안의 글은 대상·회차가 다른 별개 프로그램이라 합치지 않는다 (예: 초1~3반 / 초4~6반) */
export function sameEvent(a, b) {
  if (a.source === b.source) return false;
  if (a.start !== b.start || (a.end ?? a.start) !== (b.end ?? b.start)) return false;
  const pa = placeKey(a.place);
  const pb = placeKey(b.place);
  if (pa && pb && pa !== pb) return false;
  return similar(core(a.title), core(b.title));
}
