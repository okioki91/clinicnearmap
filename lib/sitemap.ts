import { HAS_CLINIC_PAGES } from './clinic';
import { indexableClinicSlugs } from './thin';
import { DEPT_KEYS, dept, type DeptKey } from './dept';
import { priceGroups, priceSidoPath, priceSidos } from './nonpay';
import { stationPages } from './station';
import { diseasePaths } from './disease';

/** 한 진료과의 모든 페이지 경로 */
function deptPaths(k: DeptKey): string[] {
  const D = dept(k); const base = `/${D.cfg.slug}`; const pg = priceGroups(k);
  return [
    base,
    ...(pg.length ? [`${base}/price`, ...pg.map((g) => `${base}/price/${g.key}`), ...priceSidos(k).map((x) => priceSidoPath(k, x.sido.slug))] : []),
    ...D.sidos().map((s) => D.sidoPath(s)),
    ...D.sgguPages().map(({ sido, sggu }) => D.sgguPath(sido, sggu)),
    `${base}/station`, ...stationPages(k).map((s) => `${base}/station/${s.slug}`),
    ...diseasePaths(k),
    ...(HAS_CLINIC_PAGES.includes(k) ? indexableClinicSlugs(k).map((x) => `${base}/clinic/${x}`) : []),
  ];
}

/** 사이트맵 묶음: 한 파일에 5만 주소를 넘지 않도록 공통 페이지와 진료과별로 나눈다 */
export const sitemapNames = (): string[] => ['main', ...DEPT_KEYS];
export function sitemapPaths(name: string): string[] | null {
  if (name === 'main') return ['/', '/departments', '/disease', '/eye/stats/openings', '/about', '/making', '/policy', '/correction'];
  return (DEPT_KEYS as string[]).includes(name) ? deptPaths(name as DeptKey) : null;
}
export const sitemapModified = () => dept('eye').FETCHED_AT;
