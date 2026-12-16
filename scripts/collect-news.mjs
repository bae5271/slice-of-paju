// 파주 기관들의 새 공지·알림을 모아 src/data/news.json 에 저장한다.
// 실행: npm run collect:news
// 한 기관이 실패해도 나머지는 계속 돌고, 실패한 기관은 지난번 글을 유지한다.
import fs from 'node:fs/promises';
import path from 'node:path';
import { todayKST, addDays } from './lib/util.mjs';
import { NEWS_SOURCES } from './news/sources.mjs';

const FILE = path.resolve('src/data/news.json');
const KEEP_DAYS = 60; // 게시일이 60일 넘은 글은 내린다
// 채용·입찰·위탁 같은 행정 공지와 기관 내부 안내는 독자에게 필요 없어서 뺀다
const ADMIN = /채용|근로자|입찰|계약|공시송달|합격|면접|서류전형|위탁|기간제|평가위원|선정 결과|결과 공고|개인정보|만족도 조사|주민자치회|소방.*훈련|기회소득|관리계획|사물함|당첨자 발표|사칭|칭찬|성과집|폐강|영업자|수요조사|보조금|협약|MOU|거주자우선|정산 안내/;
const norm = (t) => t.replace(/[\s\[\]<>＜＞「」『』()（）"'·:,.\-–—!?▶◀…]/g, '').toLowerCase();

const today = todayKST();
let prev = { items: [] };
try {
  prev = JSON.parse(await fs.readFile(FILE, 'utf8'));
} catch {}
const prevById = new Map(prev.items.map((x) => [x.id, x]));

const log = {};
let all = [];
for (const [name, fn] of Object.entries(NEWS_SOURCES)) {
  try {
    const res = await fn();
    log[name] = `${res.length}건`;
    all.push(...res);
  } catch (e) {
    const kept = prev.items.filter((x) => x.source === name);
    log[name] = `실패(${e.message}) → 이전 ${kept.length}건 유지`;
    all.push(...kept);
  }
}

const cutoff = addDays(today, -KEEP_DAYS);
const byId = new Map();
const seenTitle = new Set(); // 시청·관광포털처럼 같은 글을 여러 기관이 올린 경우 하나만 남긴다
// 처음 수집하는 기관의 날짜 없는 글은 「원래 있던 글」로 표시해 새 소식 맨 위에 오지 않게 한다
const knownSources = new Set(Object.keys(prev.sources ?? {}));
for (const x of all) {
  if (byId.has(x.id) || ADMIN.test(x.title) || seenTitle.has(norm(x.title))) continue;
  seenTitle.add(norm(x.title));
  const firstSeen = prevById.get(x.id)?.firstSeen ?? today;
  // 게시일이 없는 게시판은 처음 발견한 날로 대신한다 (첫 수집 때는 모두 오늘이 됨)
  const date = x.date ?? prevById.get(x.id)?.date ?? null;
  if ((date ?? firstSeen) < cutoff) continue;
  const old = prevById.get(x.id);
  const baseline = old ? old.baseline : !date && !knownSources.has(x.source);
  byId.set(x.id, { ...x, date, firstSeen, ...(baseline ? { baseline: true } : {}) });
}
const key = (x) => x.date ?? (x.baseline ? '0000' : x.firstSeen);
const items = [...byId.values()].sort((a, b) => key(b).localeCompare(key(a)) || a.agency.localeCompare(b.agency, 'ko'));

await fs.writeFile(FILE, JSON.stringify({ updated: today, sources: log, items }, null, 2) + '\n');
const fresh = items.filter((x) => x.firstSeen === today).length;
console.log(`[collect:news] ${today} 저장 ${items.length}건 (새로 찾음 ${fresh}건)`);
for (const [k, v] of Object.entries(log)) console.log(`  - ${k}: ${v}`);
