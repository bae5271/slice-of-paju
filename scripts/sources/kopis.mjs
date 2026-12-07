// KOPIS 공연예술통합전산망 공연 목록 API (파주시 공연)
// 인증키: https://www.kopis.or.kr/por/cs/openapi/openApiInfo.do 에서 무료 신청
// 환경변수 KOPIS_API_KEY 가 없으면 건너뛴다.
import * as cheerio from 'cheerio';
import { fetchText, toYMD, addDays, todayKST, sleep } from '../lib/util.mjs';

// 시도 41(경기도), 구군 4148(파주시). 결과가 비면 README의 확인 방법을 참고한다.
const SIDO = '41';
const GUGUN = '4148';

export async function collect({ today = todayKST(), days = 60 } = {}) {
  const key = process.env.KOPIS_API_KEY;
  if (!key) return { skipped: 'KOPIS_API_KEY 없음' };

  const st = today.replaceAll('-', '');
  const ed = addDays(today, days).replaceAll('-', '');
  const items = [];
  for (let cpage = 1; cpage <= 5; cpage++) {
    const url =
      `http://www.kopis.or.kr/openApi/restful/pblprfr?service=${encodeURIComponent(key)}` +
      `&stdate=${st}&eddate=${ed}&cpage=${cpage}&rows=100&signgucode=${SIDO}&signgucodesub=${GUGUN}`;
    const xml = await fetchText(url);
    const $ = cheerio.load(xml, { xmlMode: true });
    const rows = $('db');
    if (rows.length === 0) break;
    rows.each((_, el) => {
      const g = (k) => $(el).find(k).first().text().trim();
      const id = g('mt20id');
      items.push({
        id: `kopis-${id}`,
        source: 'kopis',
        sourceName: 'KOPIS',
        title: g('prfnm'),
        kind: '공연',
        genre: g('genrenm'),
        start: toYMD(g('prfpdfrom')),
        end: toYMD(g('prfpdto')),
        place: g('fcltynm'),
        host: '',
        url: `https://www.kopis.or.kr/por/db/pblprfr/pblprfrView.do?menuId=MNU_00020&mt20Id=${id}`,
      });
    });
    if (rows.length < 100) break;
    await sleep(300);
  }
  return items;
}
