// 국립민속박물관 파주: 교육 프로그램과 보존과학 전시를 행사로 모은다.
import { nfmList, nfmTitle } from '../news/api.mjs';
import { todayKST } from '../lib/util.mjs';

const NFM = 'https://www.nfm.go.kr/paju';
const base = { source: 'nfmpaju', sourceName: '국립민속박물관 파주', host: '국립민속박물관 파주' };

export async function collect() {
  const today = todayKST();
  const edu = (await nfmList('edu/plan/list', 20)).map((x) => ({
    ...base,
    id: `nfmpaju-edu-${x.edu_plan_idx}`,
    title: nfmTitle(x.edu_plan_title.replace(/^\[[^\]]+\]\s*/, '')),
    kind: '교육·체험',
    start: x.edu_plan_sdate,
    end: x.edu_plan_edate || x.edu_plan_sdate,
    place: x.edu_plan_place || '국립민속박물관 파주',
    target: x.edu_plan_target || undefined,
    status: x.edu_plan_status_str || undefined,
    url: `${NFM}/online/education/${x.edu_plan_idx}`,
  }));
  const exh = (await nfmList('conservation/exhibition/list', 10)).map((x) => ({
    ...base,
    id: `nfmpaju-exh-${x.museum_bbs_idx}`,
    title: nfmTitle(x.museum_bbs_title.replace(/^\[보존처리\]\s*/, '')),
    kind: '전시',
    start: x.museum_sdate,
    end: x.museum_edate || x.museum_sdate,
    place: x.museum_area || '국립민속박물관 파주',
    url: `${NFM}/conservation/exhibition/${x.museum_bbs_idx}`,
  }));
  return [...edu, ...exh].filter((e) => (e.end ?? e.start) >= today);
}
