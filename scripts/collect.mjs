// 모든 출처를 돌며 행사를 모으고 src/data/events.json 에 저장한다.
// 실행: npm run collect
import fs from 'node:fs/promises';
import path from 'node:path';
import { todayKST } from './lib/util.mjs';
import { norm, sameEvent } from './lib/dedupe.mjs';
import * as pajucf from './sources/pajucf.mjs';
import * as kopis from './sources/kopis.mjs';
import * as tourapi from './sources/tourapi.mjs';
import * as pajutour from './sources/pajutour.mjs';
import * as library from './sources/library.mjs';
import * as bookcity from './sources/bookcity.mjs';
import * as ggtour from './sources/ggtour.mjs';
import * as nfmpaju from './sources/nfmpaju.mjs';

const SOURCES = { pajucf, pajutour, library, bookcity, ggtour, nfmpaju, kopis, tourapi };
const DATA_DIR = path.resolve('src/data');
const EVENTS = path.join(DATA_DIR, 'events.json');
const OVERRIDES = path.join(DATA_DIR, 'overrides.json');

async function readJSON(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

const today = todayKST();
const prev = await readJSON(EVENTS, { events: [] });
const prevById = new Map(prev.events.map((e) => [e.id, e]));
const overrides = await readJSON(OVERRIDES, {});

const log = {};
let all = [];
for (const [name, mod] of Object.entries(SOURCES)) {
  try {
    const res = await mod.collect({ today });
    if (!Array.isArray(res)) {
      log[name] = res.skipped;
      continue;
    }
    log[name] = `${res.length}건`;
    all.push(...res);
  } catch (e) {
    // 실패한 출처는 지난번 데이터를 그대로 유지한다
    const kept = prev.events.filter((x) => x.source === name);
    log[name] = `실패(${e.message}) → 이전 ${kept.length}건 유지`;
    all.push(...kept);
  }
}

// 시작일이 없는 출처(출판도시)는 처음 발견한 날을 시작일로 쓴다
for (const e of all) if (!e.start) e.start = prevById.get(e.id)?.start ?? today;

// 끝난 행사 제외
all = all.filter((e) => e.start && (e.end ?? e.start) >= today);

// 출처가 여러 곳이면 같은 행사가 겹친다. 우선순위: 재단 > 시 문화관광포털 > 도서관 > 출판도시 > KOPIS > 관광공사
const rank = { pajucf: 0, pajutour: 1, library: 2, bookcity: 3, ggtour: 4, nfmpaju: 5, kopis: 6, tourapi: 7 };
all.sort((a, b) => rank[a.source] - rank[b.source]);
const seen = new Map();
const merged = [];
for (const e of all) {
  const key = `${norm(e.title)}|${e.start}`;
  // 제목이 똑같거나, 출처마다 제목을 조금 다르게 붙인 같은 행사면 우선순위 높은 쪽에 합친다
  const first = seen.get(key) ?? merged.find((m) => sameEvent(m, e));
  if (first) {
    first.alsoAt = [...(first.alsoAt ?? []), { sourceName: e.sourceName, url: e.url }];
    continue;
  }
  const old = prevById.get(e.id);
  const item = { ...e, firstSeen: old?.firstSeen ?? today, ...(overrides[e.id] ?? {}) };
  seen.set(key, item);
  merged.push(item);
}

merged.sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title, 'ko'));

await fs.mkdir(DATA_DIR, { recursive: true });
await fs.writeFile(
  EVENTS,
  JSON.stringify({ updated: today, sources: log, events: merged }, null, 2) + '\n',
);

const fresh = merged.filter((e) => e.firstSeen === today).length;
console.log(`[collect] ${today} 저장 ${merged.length}건 (새로 찾음 ${fresh}건)`);
for (const [k, v] of Object.entries(log)) console.log(`  - ${k}: ${v}`);
