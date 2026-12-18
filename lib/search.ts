import { DEPT_KEYS, dept, type DeptKey } from './dept';
import { clinicPath } from './clinic';
import { stationPages } from './station';

/** 메인 검색창이 진료과를 고르면 받아 가는 목록. 브라우저에서 바로 거르도록 작게 만든다.
 *  r: 시도 [주소 조각, 이름, 시군구 [주소 조각, 이름, 페이지 있음 1/0, 동 목록]]
 *  c: 상세 페이지가 있는 기관 [이름, 상세 주소 조각, 시도 번호, 시군구 번호, 동]
 *     주소 조각은 보통 '시도-시군구-'로 시작해 그 앞부분을 빼고 싣는다. 다르게 생긴 주소는 앞에 '!'를 붙여 통째로 싣는다.
 *  s: 역 페이지가 있는 지하철역 [주소 조각, 이름, 시도 이름, 노선] */
export type SearchIndex = {
  k: string; name: string; main: string;
  r: [string, string, [string, string, 0 | 1, string[]][]][];
  c: [string, string, number, number, string][];
  s: [string, string, string, string][];
};

export function searchIndex(k: DeptKey): SearchIndex {
  const D = dept(k);
  const sidos = D.sidos();
  const r: SearchIndex['r'] = [];
  const c: SearchIndex['c'] = [];
  sidos.forEach((s, i) => {
    const gs: [string, string, 0 | 1, string[]][] = [];
    s.sggus.forEach((g, j) => {
      const dongs = new Set<string>();
      for (const x of g.items) {
        if (x.dong) dongs.add(x.dong);
        const p = clinicPath(k, x);
        if (!p) continue;
        const slug = p.split('/').pop()!; const pre = `${s.slug}-${g.slug}-`;
        c.push([x.name, slug.startsWith(pre) ? slug.slice(pre.length) : `!${slug}`, i, j, x.dong ?? '']);
      }
      gs.push([g.slug, g.name, g.hasPage ? 1 : 0, [...dongs].sort((a, b) => a.localeCompare(b, 'ko'))]);
    });
    r.push([s.slug, s.name, gs]);
  });
  const s = stationPages(k).map((x) => [x.slug, x.name, x.sido, x.lines.join('·')] as [string, string, string, string])
    .sort((a, b) => a[1].localeCompare(b[1], 'ko'));
  return { k: D.cfg.slug, name: D.cfg.name, main: D.cfg.main, r, c, s };
}

export const searchDepts = () => DEPT_KEYS.map((k) => ({ key: k, slug: dept(k).cfg.slug, name: dept(k).cfg.name }));
export const deptBySlug = (slug: string) => DEPT_KEYS.find((k) => dept(k).cfg.slug === slug);
