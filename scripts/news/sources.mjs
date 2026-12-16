// 「새 소식」 수집기 목록을 data/agencies.json 에서 만든다.
// - boards 가 있는 기관: 공통 게시판 수집기(generic.mjs)
// - api 가 있는 기관: 데이터 주소를 바로 읽는 수집기(api.mjs)
// - 도서관: 도서관 공지사항 수집기(library.mjs)
import fs from 'node:fs/promises';
import { sleep } from '../lib/util.mjs';
import { collectBoard } from './generic.mjs';
import { collectNotices as libraryNotices } from '../sources/library.mjs';
import * as api from './api.mjs';

const { agencies } = JSON.parse(await fs.readFile(new URL('../../data/agencies.json', import.meta.url), 'utf8'));

export const NEWS_SOURCES = {};
for (const ag of agencies) {
  if (ag.api) { NEWS_SOURCES[ag.id] = api[ag.api]; continue; }
  if (!ag.boards?.length) continue;
  NEWS_SOURCES[ag.id] = async () => {
    const items = [];
    for (const board of ag.boards) {
      items.push(...(await collectBoard(ag, board)));
      await sleep(500);
    }
    return items;
  };
}
NEWS_SOURCES.library = libraryNotices;
