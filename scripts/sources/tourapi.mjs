// 한국관광공사 TourAPI 4.0 (KorService2) 행사·축제 정보
// 인증키: 공공데이터포털(data.go.kr)에서 '한국관광공사_국문 관광정보 서비스_GW' 활용 신청
// 환경변수 TOURAPI_KEY (일반 인증키, Decoding 값)가 없으면 건너뛴다.
import { fetchText, toYMD, todayKST, guessKind, sleep } from '../lib/util.mjs';

const ENDPOINT = 'https://apis.data.go.kr/B551011/KorService2/searchFestival2';

export async function collect({ today = todayKST() } = {}) {
  const key = process.env.TOURAPI_KEY;
  if (!key) return { skipped: 'TOURAPI_KEY 없음' };

  // 이미 시작해서 진행 중인 행사도 잡도록 시작일 기준을 3개월 앞당긴다
  const from = new Date(`${today}T00:00:00Z`);
  from.setUTCMonth(from.getUTCMonth() - 3);
  const eventStartDate = from.toISOString().slice(0, 10).replaceAll('-', '');

  const items = [];
  for (let pageNo = 1; pageNo <= 5; pageNo++) {
    const qs = new URLSearchParams({
      serviceKey: key,
      MobileOS: 'ETC',
      MobileApp: 'PajuEvents',
      _type: 'json',
      areaCode: '31', // 경기도
      eventStartDate,
      numOfRows: '100',
      pageNo: String(pageNo),
    });
    const text = await fetchText(`${ENDPOINT}?${qs}`);
    let body;
    try {
      body = JSON.parse(text).response.body;
    } catch {
      throw new Error(`TourAPI 응답을 읽지 못함: ${text.slice(0, 200)}`);
    }
    const list = body.items?.item ?? [];
    for (const it of [].concat(list)) {
      if (!/파주/.test(it.addr1 ?? '')) continue; // 경기도 전체 중 파주만
      items.push({
        id: `tour-${it.contentid}`,
        source: 'tourapi',
        sourceName: '한국관광공사',
        title: it.title,
        kind: guessKind(it.title) === '행사' ? '축제' : guessKind(it.title),
        start: toYMD(it.eventstartdate),
        end: toYMD(it.eventenddate),
        place: [it.addr1, it.addr2].filter(Boolean).join(' '),
        host: '',
        url: `https://korean.visitkorea.or.kr/search/search_list.do?keyword=${encodeURIComponent(it.title)}`,
      });
    }
    if (pageNo * 100 >= Number(body.totalCount ?? 0)) break;
    await sleep(300);
  }
  return items;
}
