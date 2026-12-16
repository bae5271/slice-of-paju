// 「이번 주말 파주 뭐 하지」 블로그 초안을 drafts/ 폴더에 만든다.
// 실행: npm run draft  (날짜 지정: npm run draft -- 2026-12-10)
// 네이버 블로그 편집기에 그대로 붙여 넣을 수 있게 마크다운 기호 없이 쓴다.
// [ ] 로 표시한 곳은 직접 채우는 자리다. 사진과 경험은 꼭 직접 넣는다.
import fs from 'node:fs/promises';
import path from 'node:path';
import { groupEvents, formatPeriod, todayKST, addDays, overlaps, notForWeekend, KINDS } from '../src/lib/events.js';

const today = process.argv[2] ?? todayKST();
const data = JSON.parse(await fs.readFile('src/data/events.json', 'utf8'));
const { weekend, dated: datedAll, longRun } = groupEvents(data.events, today);
// 도서관 장기 프로그램, 모집·마감 글은 주말에 들를 일정이 아니라서 뺀다 (주말 목록은 groupEvents가 이미 뺌)
const skipped = datedAll.filter(notForWeekend);
const dated = datedAll.filter((e) => !notForWeekend(e));
const weekEnd = addDays(weekend.to, 5); // 주말 + 다음 주 평일까지
const nextWeek = dated.filter((e) => !overlaps(e, weekend.from, weekend.to) && overlaps(e, addDays(weekend.to, 1), weekEnd));

const m = Number(weekend.from.slice(5, 7));
const wk = Math.ceil(Number(weekend.from.slice(8, 10)) / 7);
const wkLabel = formatPeriod({ start: weekend.from, end: weekend.to });

const line = (e, i) =>
  [
    `${i + 1}. ${e.title}`,
    `- 일정: ${formatPeriod(e)}`,
    e.place && `- 장소: ${e.place}`,
    `- 분류: ${e.kind}${e.host && e.host !== e.sourceName ? ` (${e.host})` : ''}`,
    `- 자세히 보기·예매: ${e.url}`,
    `[한 줄 코멘트: 누구와 가면 좋은지, 예매 팁 등]`,
  ]
    .filter(Boolean)
    .join('\n');

const byKind = (list) =>
  KINDS.map((k) => [k, list.filter((e) => e.kind === k)])
    .filter(([, l]) => l.length)
    .map(([k, l]) => `■ ${k}\n\n${l.map(line).join('\n\n')}`)
    .join('\n\n\n');

const titles = [
  `파주 주말 가볼만한곳 ${m}월 ${wk}주차, 공연·전시 일정 정리`,
  `이번 주말 파주 뭐 하지? ${wkLabel} 파주 행사 모음`,
  `파주 아이와 가볼만한곳 찾는다면, ${m}월 ${wk}주 파주 문화행사 일정`,
];

const tags = ['파주가볼만한곳', '파주주말', '파주행사', '파주공연', '파주여행', '파주문화재단', '운정', '파주데이트', `파주${m}월행사`, '주말나들이'];

const body = `제목 후보 (하나 골라 쓰기)
${titles.map((t) => `- ${t}`).join('\n')}

==================== 여기부터 본문 ====================

[대표 사진: 직접 찍은 파주 사진 1장]

안녕하세요, 파주를 걷고 기록하는 퀄키파이예요.
이번 주말 ${wkLabel}, 파주에서 열리는 공연과 전시, 행사를 모아 봤어요.
[요즘 파주 날씨나 분위기 한두 문장]

${weekend.items.length ? `━━━━━━━━━━━━━━
이번 주말 일정 (${wkLabel})
━━━━━━━━━━━━━━

${byKind(weekend.items)}` : `이번 주말에는 공식 일정이 많지 않아요. [대신 추천할 산책 코스나 카페]`}

${nextWeek.length ? `
━━━━━━━━━━━━━━
미리 챙겨 두면 좋은 다음 주 일정
━━━━━━━━━━━━━━

${nextWeek.map(line).join('\n\n')}` : ''}

${longRun.length ? `
━━━━━━━━━━━━━━
꾸준히 열리는 프로그램·공간
━━━━━━━━━━━━━━

${longRun.map((e) => `- ${e.title} · ${e.place}
  ${e.url}`).join('\n')}` : ''}

[퀄키파이 추천: 이번 주 동선에 붙이면 좋은 카페·맛집·산책길 1곳, 직접 다녀온 곳만]

일정과 예매 정보는 바뀔 수 있으니 가기 전에 원문 링크에서 한 번 더 확인해 주세요.
파주 행사 전체 일정은 웹에서 매일 업데이트하고 있어요. [웹사이트 주소]

${tags.map((t) => `#${t}`).join(' ')}
`.replace(/\n{4,}/g, '\n\n\n');

await fs.mkdir('drafts', { recursive: true });
const file = path.join('drafts', `${weekend.from}-weekend.txt`);
await fs.writeFile(file, body);
console.log(`[draft] ${file} (이번 주말 ${weekend.items.length}건, 다음 주 ${nextWeek.length}건, 장기 프로그램·모집·마감 ${skipped.length}건 제외)`);
