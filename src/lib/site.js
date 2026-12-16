// 사이트 공통: 절대 주소 만들기
export function siteUrl(site, base, path = '') {
  const b = (base || '/').replace(/\/?$/, '/');
  return site ? `${site.origin}${b}${path}` : `${b}${path}`;
}
export const escXml = (s) =>
  String(s ?? '').replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
