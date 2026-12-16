// 경기관광공사 「축제/행사안내」 중 파주에서 열리는 것만.
// 사이트가 쓰는 데이터 주소(/api/v1/travel-info/festival?month=)를 이번 달·다음 달로 읽는다.
import { fetchText, todayKST, toYMD, cleanTitle, guessKind } from '../lib/util.mjs';

const PAJU = { sido: 31, sgg: 34 }; // 한국관광공사 지역 코드: 경기도 파주시
const d8 = (s) => (s ? toYMD(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`) : null);

export async function collect() {
  const now = todayKST();
  const m = Number(now.slice(5, 7));
  const out = new Map();
  for (const month of [m, (m % 12) + 1]) {
    const d = JSON.parse(await fetchText(`https://ggtour.or.kr/api/v1/travel-info/festival?month=${month}`));
    const list = Array.isArray(d.data) ? d.data : Object.values(d.data).find(Array.isArray) ?? [];
    for (const x of list) {
      if (x.sido !== PAJU.sido || x.sgg !== PAJU.sgg || out.has(x.cotId)) continue;
      const f = x.additionalFestivalMo ?? {};
      const title = cleanTitle(x.title);
      out.set(x.cotId, {
        id: `ggtour-${x.cotId}`,
        source: 'ggtour',
        sourceName: '경기관광공사',
        title,
        kind: x.cat2 === 'A0207' ? '축제' : guessKind(title),
        start: d8(f.eventStartDate),
        end: d8(f.eventEndDate) ?? d8(f.eventStartDate),
        place: f.eventPlace || '',
        host: '',
        url: `https://ggtour.or.kr/travel-info/festival/${x.cotId}`,
      });
    }
  }
  return [...out.values()];
}
