import { siteUrl } from '../lib/site.js';
export function GET({ site }) {
  const base = import.meta.env.BASE_URL;
  const u = (p) => siteUrl(site, base, p);
  const body = `# Slice of Paju

> 파주문화재단, 파주시, 출판도시, 헤이리 등 파주 기관의 행사·공연·전시와 새 소식을 매일 모아 보여 주는 파주 여행 지도 사이트입니다. 일정과 예매는 각 기관 원문에서 확인하도록 원문 링크를 함께 답니다.

## 주요 페이지
- [행사·공연](${u('')}): 이번 주말 행사와 다가오는 일정, 상시 운영 장소
- [새 소식](${u('news/')}): 파주 기관 게시판 공지 모음
- [문의](${u('contact/')}): 정보 정정과 제휴 문의

## 피드
- [RSS](${u('rss.xml')}): 새 소식 피드
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
