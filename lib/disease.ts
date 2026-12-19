// 질병으로 찾기: 심평원 병원진료정보조회서비스의 '의원별 다빈도 질병 5개'를 질병 기준으로 묶는다.
// 원자료는 의원마다 5개 질병 이름(가나다순)뿐이라, 여기서는 "그 질병이 5개 안에 들어간 의원"만 센다.
// 순위나 진료 실적 비교가 아니며, 목록에 없다고 그 질병을 진료하지 않는다는 뜻도 아니다.
import { detailOf } from './clinic';
import { dept, josa, type Clinic, type DeptKey, type Sggu, type Sido } from './dept';

/** 질병으로 찾기를 여는 진료과. 치과의원·한의원은 심평원이 이 자료를 공개하지 않고,
 *  성형외과는 미용 목적 진료가 집계에서 빠져 감기·손상 같은 항목만 남아 뺐다. */
export const DISEASE_DEPTS: DeptKey[] = ['eye', 'ortho'];

/** 질병 페이지를 만드는 질병과 주소. 그 진료과와 관련 있는 질병만 고른 목록이다 (원자료 이름은 앞뒤 공백을 지운 값) */
const SLUGS: Partial<Record<DeptKey, Record<string, string>>> = {
  eye: {
    '백내장': 'cataract', '녹내장': 'glaucoma', '망막(맥락막·유리체) 질환': 'retina', '안구건조증': 'dry-eye',
    '알레르기성 결막염': 'allergic-conjunctivitis', '각막염': 'keratitis', '시력저하': 'vision-loss', '근시': 'myopia',
    '사시': 'strabismus', '각막이식질환': 'corneal-transplant', '손상': 'injury',
  },
  ortho: {
    '골관절염(퇴행성 관절증)': 'osteoarthritis', '척추질환': 'spine', '척추관 협착증': 'spinal-stenosis', '경추질환': 'cervical-spine',
    '거북목(일자목)증후군': 'text-neck', '관절병증': 'arthropathy', '회전근개 질환': 'rotator-cuff', '오십견': 'frozen-shoulder',
    '골절': 'fracture', '발목염좌긴장': 'ankle-sprain', '골다공증': 'osteoporosis', '근막통증증후군': 'myofascial-pain',
    '외측상과염(테니스 엘보)': 'tennis-elbow', '손상': 'injury',
  },
};
/** 전국에서 이 수 이상의 의원에 나온 질병만 페이지를 만든다 */
export const MIN_NATIONAL = 10;
/** 시군구 질병 페이지는 의원이 이 수 이상일 때만 만든다 (얇은 페이지 방지) */
export const MIN_LOCAL = 3;

/** 괄호를 뺀 마지막 글자로 조사를 고른다: 골관절염(퇴행성 관절증) → 을 */
export const jo = (w: string, a: string, b: string) => josa(w.replace(/\s*\([^)]*\)\s*$/, ''), a, b);

export type Local = { sido: Sido; sggu: Sggu; clinics: Clinic[]; withData: number };
export type Disease = { name: string; slug: string; clinics: Clinic[]; locals: Local[] };
type Model = { diseases: Disease[]; withData: Clinic[]; bySggu: Map<string, { sido: Sido; sggu: Sggu; withData: number }>; ym: string };

const cache = new Map<DeptKey, Model>();
const topOf = (k: DeptKey, id: string) => (detailOf(k, id)?.top?.list ?? []).map((x) => x.replace(/\s+/g, ' ').trim());
const ymOf = (k: DeptKey, id: string) => detailOf(k, id)?.top?.ym ?? '';

function model(k: DeptKey): Model {
  const hit = cache.get(k);
  if (hit) return hit;
  const D = dept(k);
  const slugs = SLUGS[k] ?? {};
  // 시군구 페이지가 있는 곳만 지역 질병 페이지를 만든다
  const pageOf = new Map<string, { sido: Sido; sggu: Sggu }>();
  for (const p of D.sgguPages()) pageOf.set(p.sggu.code, p);
  const withData: Clinic[] = [];
  const byName = new Map<string, Clinic[]>();
  const bySggu = new Map<string, { sido: Sido; sggu: Sggu; withData: number }>();
  const yms = new Map<string, number>();
  for (const c of D.ALL.filter(D.cfg.isMain)) {
    const list = topOf(k, c.id);
    if (!list.length) continue;
    withData.push(c);
    const ym = ymOf(k, c.id); yms.set(ym, (yms.get(ym) ?? 0) + 1);
    const p = pageOf.get(c.sgguCode);
    if (p) { const e = bySggu.get(p.sggu.code) ?? { ...p, withData: 0 }; e.withData++; bySggu.set(p.sggu.code, e); }
    for (const n of list) if (slugs[n]) byName.set(n, [...(byName.get(n) ?? []), c]);
  }
  const ko = (a: Clinic, b: Clinic) => a.name.localeCompare(b.name, 'ko');
  const diseases = [...byName.entries()]
    .filter(([, list]) => list.length >= MIN_NATIONAL)
    .map(([name, list]) => {
      const g = new Map<string, Clinic[]>();
      for (const c of list) if (pageOf.has(c.sgguCode)) g.set(c.sgguCode, [...(g.get(c.sgguCode) ?? []), c]);
      const locals = [...g.entries()].filter(([, l]) => l.length >= MIN_LOCAL)
        .map(([code, l]) => ({ ...pageOf.get(code)!, clinics: l.sort(ko), withData: bySggu.get(code)!.withData }))
        .sort((a, b) => a.sido.name.localeCompare(b.sido.name, 'ko') || a.sggu.name.localeCompare(b.sggu.name, 'ko'));
      return { name, slug: slugs[name], clinics: list.sort(ko), locals };
    })
    .sort((a, b) => b.clinics.length - a.clinics.length);
  const ym = [...yms.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  const m = { diseases, withData, bySggu, ym };
  cache.set(k, m);
  return m;
}

export const hasDiseases = (k: DeptKey) => DISEASE_DEPTS.includes(k) && model(k).diseases.length > 0;
export const diseasesOf = (k: DeptKey) => (DISEASE_DEPTS.includes(k) ? model(k).diseases : []);
export const clinicsWithData = (k: DeptKey) => model(k).withData;
/** 자료의 기준년월을 '2026년 6월'로 (가장 많은 기관의 값) */
export const diseaseAsOf = (k: DeptKey) => { const ym = model(k).ym; return ym.length === 6 ? `${ym.slice(0, 4)}년 ${Number(ym.slice(4))}월` : ''; };
export const diseaseBySlug = (k: DeptKey, slug: string) => diseasesOf(k).find((d) => d.slug === slug);
export const localOf = (k: DeptKey, d: Disease, sido: string, sggu: string) => d.locals.find((l) => l.sido.slug === sido && l.sggu.slug === sggu);
/** 이 시군구에서 다빈도 자료가 있는 주력 의원 수 */
export const withDataIn = (k: DeptKey, sgguCode: string) => model(k).bySggu.get(sgguCode)?.withData ?? 0;

export const diseaseIndexPath = (k: DeptKey) => `/${dept(k).cfg.slug}/disease`;
export const diseasePath = (k: DeptKey, d: Disease) => `/${dept(k).cfg.slug}/disease/${d.slug}`;
export const localPath = (k: DeptKey, d: Disease, l: { sido: Sido; sggu: Sggu }) => `/${dept(k).cfg.slug}/disease/${d.slug}/${l.sido.slug}/${l.sggu.slug}`;

/** 한 시군구에서 볼 수 있는 질병 페이지들 (시군구 목록 페이지에 붙인다) */
export const localsInSggu = (k: DeptKey, sgguCode: string) =>
  diseasesOf(k).flatMap((d) => { const l = d.locals.find((x) => x.sggu.code === sgguCode); return l ? [{ d, l }] : []; });

/** 상세 페이지의 질병 태그가 갈 곳: 그 시군구 질병 페이지가 있으면 그곳, 없으면 전국 질병 페이지 */
export function diseaseLink(k: DeptKey, c: Clinic, rawName: string): string | null {
  if (!DISEASE_DEPTS.includes(k)) return null;
  const name = rawName.replace(/\s+/g, ' ').trim();
  const d = diseasesOf(k).find((x) => x.name === name);
  if (!d) return null;
  const l = d.locals.find((x) => x.sggu.code === c.sgguCode);
  return l ? localPath(k, d, l) : diseasePath(k, d);
}

/* 시도 질병 페이지: 그 시도에 시군구 질병 페이지가 이 수 이상일 때만 만든다 (시군구 페이지 하나와 겹치는 페이지 방지) */
export const MIN_SIDO_LOCALS = 2;
/** 시도 질병 페이지를 여는 진료과 (라우트가 있는 곳만) */
export const SIDO_DISEASE_DEPTS: DeptKey[] = ['eye'];
export type SidoDisease = { sido: Sido; clinics: Clinic[]; locals: Local[]; withData: number };
const sidoCache = new Map<string, SidoDisease[]>();
export function sidoDiseases(k: DeptKey, d: Disease): SidoDisease[] {
  const key = `${k}:${d.slug}`;
  const hit = sidoCache.get(key); if (hit) return hit;
  if (!SIDO_DISEASE_DEPTS.includes(k)) return [];
  const out = dept(k).sidos().flatMap((s) => {
    const locals = d.locals.filter((l) => l.sido.code === s.code);
    if (locals.length < MIN_SIDO_LOCALS) return [];
    const clinics = d.clinics.filter((c) => c.sidoCode === s.code);
    const withData = model(k).withData.filter((c) => c.sidoCode === s.code).length;
    return [{ sido: s, clinics, locals, withData }];
  });
  sidoCache.set(key, out);
  return out;
}
export const sidoDiseaseOf = (k: DeptKey, d: Disease, sidoSlug: string) => sidoDiseases(k, d).find((x) => x.sido.slug === sidoSlug)?.clinics;
export const sidoDiseaseEntry = (k: DeptKey, d: Disease, sidoSlug: string) => sidoDiseases(k, d).find((x) => x.sido.slug === sidoSlug);
export const sidoDiseasePath = (k: DeptKey, d: Disease, s: { slug: string }) => `/${dept(k).cfg.slug}/disease/${d.slug}/${s.slug}`;
/** 한 시도에서 볼 수 있는 시도 질병 페이지들 (시도 목록 페이지에 붙인다) */
export const sidoDiseasesIn = (k: DeptKey, sidoSlug: string) =>
  diseasesOf(k).flatMap((d) => { const x = sidoDiseaseEntry(k, d, sidoSlug); return x ? [{ d, x }] : []; });

/** 사이트맵용 */
export const diseasePaths = (k: DeptKey) => (hasDiseases(k)
  ? [diseaseIndexPath(k), ...diseasesOf(k).flatMap((d) => [diseasePath(k, d), ...sidoDiseases(k, d).map((x) => sidoDiseasePath(k, d, x.sido)), ...d.locals.map((l) => localPath(k, d, l))])]
  : []);
