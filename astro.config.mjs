// @ts-check
import { defineConfig } from 'astro/config';

// GitHub Pages 주소가 https://아이디.github.io/저장소이름/ 이면
// 저장소 설정 > Variables 에 SITE_URL=https://아이디.github.io, BASE_PATH=/저장소이름 을 넣는다.
// 개인 도메인을 연결하면 BASE_PATH 는 비워 둔다.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
});
