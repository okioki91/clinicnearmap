import { OVERRIDES, dept, type Clinic, type DeptKey } from './dept';
import { hoursChanges } from './hours';

// 큰 JSON은 import 하면 타입 검사기가 내용을 통째로 분석해 빌드가 10분 넘게 걸린다. require 로 불러 형태만 아래에서 지정한다.
/* eslint-disable @typescript-eslint/no-require-imports */
const J = {
  slugs: { eye: require('../data/slugs-eye.json'), dental: require('../data/slugs-dental.json'), ortho: require('../data/slugs-ortho.json'), plastic: require('../data/slugs-plastic.json'), korean: require('../data/slugs-korean.json'), internal: require('../data/slugs-internal.json'), peds: require('../data/slugs-peds.json'), ent: require('../data/slugs-ent.json'), derm: require('../data/slugs-derm.json') },
  detail: { eye: require('../data/detail-eye.json'), dental: require('../data/detail-dental.json'), ortho: require('../data/detail-ortho.json'), plastic: require('../data/detail-plastic.json'), korean: require('../data/detail-korean.json'), internal: require('../data/detail-internal.json'), peds: require('../data/detail-peds.json'), ent: require('../data/detail-ent.json'), derm: require('../data/detail-derm.json') },
  pharm: { eye: require('../data/pharmacy-eye.json'), dental: require('../data/pharmacy-dental.json'), ortho: require('../data/pharmacy-ortho.json'), plastic: require('../data/pharmacy-plastic.json'), korean: require('../data/pharmacy-korean.json'), internal: require('../data/pharmacy-internal.json'), peds: require('../data/pharmacy-peds.json'), ent: require('../data/pharmacy-ent.json'), derm: require('../data/pharmacy-derm.json') },
  asm: { eye: require('../data/asm-eye.json'), dental: require('../data/asm-dental.json'), ortho: require('../data/asm-ortho.json'), plastic: require('../data/asm-plastic.json'), korean: require('../data/asm-korean.json'), internal: require('../data/asm-internal.json'), peds: require('../data/asm-peds.json'), ent: require('../data/asm-ent.json'), derm: require('../data/asm-derm.json') },
  changes: { eye: require('../data/changes-eye.json'), dental: require('../data/changes-dental.json'), ortho: require('../data/changes-ortho.json'), plastic: require('../data/changes-plastic.json'), korean: require('../data/changes-korean.json'), internal: require('../data/changes-internal.json'), peds: require('../data/changes-peds.json'), ent: require('../data/changes-ent.json'), derm: require('../data/changes-derm.json') },
} as Record<'slugs' | 'detail' | 'pharm' | 'asm' | 'changes', Record<DeptKey, unknown>>;
const pharmAll: unknown = require('../data/pharmacy.json');
/* eslint-enable @typescript-eslint/no-require-imports */

export type Detail = {
  sdr?: { n: string; c: number }[];
  fac?: { beds: number; hi: number; std: number; op: number; er: number; icu: number; org: string | null; zip: string | null };
  eq?: { n: string; c: number }[];
  spcl?: string[];
  /** 심평원에 신고된 진료과목 이름 목록 (코드 순서). 이 항목을 받기 전에 조회한 기관에는 없다 */
  dgs?: string[];
  /** 병원진료정보조회서비스: 지난 1년 다빈도 질병 5개 (순위 아님, 가나다순), ym 은 기준년월 YYYYMM */
  top?: { ym: string; subj: string | null; list: string[] };
};
type DetailData = { source: string; fetchedAt: string; targets: number; checked: number; items: Record<string, Detail>; checkedIds: string[] };
type Change = { id: string; date: string; field: string; from: string | number | null; to: string | number | null };

const SLUGS = J.slugs as Record<DeptKey, Record<string, string>>;
const DETAIL = J.detail as Record<DeptKey, DetailData>;
const CHANGES = Object.fromEntries(Object.entries(J.changes).map(([k, v]) => [k, (v as { items: Change[] }).items])) as Record<DeptKey, Change[]>;

/** 상세 페이지 경로(app/<과>/clinic)가 만들어진 진료과 */
export const HAS_CLINIC_PAGES: DeptKey[] = ['eye', 'dental', 'ortho', 'plastic', 'korean', 'internal', 'peds', 'ent', 'derm'];
/** 여러 진료과에 함께 나오는 병원(종합병원 등)은 HAS_CLINIC_PAGES 순서로 처음 나오는 진료과의 페이지를 대표 주소로 삼는다.
 *  나머지 진료과 페이지는 사용자에게는 그대로 보이고, 검색엔진에는 대표 주소만 알린다 (canonical, 사이트맵). */
export const primaryKey = (k: DeptKey, id: string): DeptKey => HAS_CLINIC_PAGES.find((x) => SLUGS[x][id]) ?? k;
/** 상세 페이지가 있는 기관이면 그 주소 */
export const clinicPath = (k: DeptKey, c: Clinic) => (HAS_CLINIC_PAGES.includes(k) && SLUGS[k][c.id] ? `/${dept(k).cfg.slug}/clinic/${SLUGS[k][c.id]}` : undefined);

const bySlug = new Map<DeptKey, Map<string, Clinic>>();
function index(k: DeptKey) {
  if (!bySlug.has(k)) {
    const m = new Map<string, Clinic>();
    for (const c of dept(k).ALL) { const s = SLUGS[k][c.id]; if (s) m.set(s, c); }
    bySlug.set(k, m);
  }
  return bySlug.get(k)!;
}
export const clinicSlugs = (k: DeptKey) => [...index(k).keys()];
/** 사이트맵에 넣을 상세 페이지: 이 진료과가 대표 주소인 기관만 */
export const primaryClinicSlugs = (k: DeptKey) => [...index(k).entries()].filter(([, c]) => primaryKey(k, c.id) === k).map(([slug]) => slug);
/** 대표 상세 페이지 주소 */
export const canonicalClinicPath = (k: DeptKey, c: Clinic) => clinicPath(primaryKey(k, c.id), c) ?? clinicPath(k, c);
export const clinicBySlug = (k: DeptKey, slug: string) => index(k).get(slug);

/** 예전에 상세 페이지가 있었지만 이번 심평원 목록에서 빠진 기관(폐업, 이전 등)의 주소면, 그 기관이 있던 시군구 목록 주소를 돌려준다.
 *  주소(slug)는 '시도-시군구-이름' 꼴이라 앞부분으로 시군구를 찾는다. 처음 보는 주소면 undefined (그대로 404). */
const knownSlugs = new Map<DeptKey, Set<string>>();
export function goneClinicPath(k: DeptKey, slug: string): string | undefined {
  if (!knownSlugs.has(k)) knownSlugs.set(k, new Set(Object.values(SLUGS[k])));
  if (!knownSlugs.get(k)!.has(slug) || index(k).has(slug)) return undefined;
  const D = dept(k); const base = `/${D.cfg.slug}`;
  let best: { path: string; len: number } | undefined;
  for (const s of D.sidos()) {
    if (slug.startsWith(`${s.slug}-`) && (!best || best.len < s.slug.length + 1)) best = { path: `${base}/${s.slug}`, len: s.slug.length + 1 };
    for (const g of s.sggus) {
      const pre = `${s.slug}-${g.slug}-`;
      if (slug.startsWith(pre) && (!best || best.len < pre.length)) best = { path: g.hasPage ? `${base}/${s.slug}/${g.slug}` : `${base}/${s.slug}`, len: pre.length };
    }
  }
  return best?.path ?? base;
}

// 다빈도 질병만 먼저 받아 둔 파일 (scripts/fetch-top5.mjs). 상세정보 갱신이 그 기관까지 오면 그쪽 값을 쓴다.
const TOP5: Partial<Record<DeptKey, { items: Record<string, NonNullable<Detail['top']>> }>> = {
  ortho: require('../data/top5-ortho.json'),
  plastic: require('../data/top5-plastic.json'),
};
export const detailOf = (k: DeptKey, id: string): Detail | null => {
  const d = DETAIL[k].items[id] ?? null;
  const t = TOP5[k]?.items[id];
  return t && !d?.top ? { ...d, top: t } : d;
};
/** 상세 자료를 이 기관에 대해 조회해 봤는지 (안 했으면 '수집 중'으로 표시) */
const checkedSet = new Map<DeptKey, Set<string>>();
export const detailChecked = (k: DeptKey, id: string) => {
  if (!checkedSet.has(k)) checkedSet.set(k, new Set(DETAIL[k].checkedIds));
  return checkedSet.get(k)!.has(id);
};
export const detailFetchedAt = (k: DeptKey) => DETAIL[k].fetchedAt;

/** 이 기관의 변경 기록: 공공데이터 변경 + 진료시간 변경 + 정정 요청 반영 (최신순) */
export function changesOf(k: DeptKey, id: string) {
  const rows = [
    ...CHANGES[k].filter((c) => c.id === id).map((c) => ({ date: c.date, text: c.from === null ? `${c.field}: ${c.to}` : c.to === null ? `${c.field}: ${c.from}` : `${c.field} 변경: ${c.from} → ${c.to}` })),
    ...hoursChanges(id).map((c) => ({ date: c.date, text: `진료시간 변경: ${c.from} → ${c.to}` })),
    ...OVERRIDES.filter((o) => o.id === id).map((o) => ({ date: o.date, text: `정정 반영: ${o.note}` })),
  ];
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

export type Pharmacy = { n: string; a: string | null; t: string | null; d: number; h: Record<string, string>; y?: number; x?: number };
type PharmShared = { fetchedAt: string; radius: number; ph: Record<string, Omit<Pharmacy, 'd'>> };
type PharmData = { items: Record<string, { total: number; list: [string, number][] }> };
const PHARM_ALL = pharmAll as unknown as PharmShared;
const PHARM = J.pharm as Record<DeptKey, PharmData>;
/** 기관 300m 안 약국 (가까운 순). 아직 받지 않았으면 null */
export const pharmaciesOf = (k: DeptKey, id: string): { total: number; list: Pharmacy[] } | null => {
  const v = PHARM[k].items[id];
  if (!v) return null;
  return { total: v.total, list: v.list.filter(([pid]) => PHARM_ALL.ph[pid]).map(([pid, d]) => ({ ...PHARM_ALL.ph[pid], d })) };
};
export const pharmMeta = (_k: DeptKey) => ({ fetchedAt: PHARM_ALL.fetchedAt, radius: PHARM_ALL.radius });

/** 심평원 병원평가정보서비스 평가항목. 번호와 이름은 공식 오픈API 활용가이드(2025-02-19판)의 응답 항목 표를 그대로 옮겼다.
 * 16번(천식)은 '양호한 기관 공개' 방식이라 값(0, 2 등)의 뜻이 가이드에 없어 싣지 않는다. */
export const ASM_ITEMS: Record<string, string> = {
  '01': '급성기뇌졸중', '03': '혈액투석', '04': '의료급여정신과', '05': '수술부위 감염예방 항생제', '06': '관상동맥우회술',
  '07': '급성상기도감염 항생제 처방률', '08': '주사제 처방률', '09': '약품목수', '10': '요양병원', '12': '대장암', '13': '위암',
  '14': '유방암', '15': '폐암', '17': '만성폐쇄성폐질환', '18': '폐렴', '19': '중환자실', '20': '신생아중환자실',
  '21': '마취', '22': '정신건강 입원영역', '23': '급성하기도감염 항생제 처방률', '24': '고혈압·당뇨병',
};
type AsmData = { source: string; fetchedAt: string; items: Record<string, Record<string, number | string>> };
const ASM = J.asm as Record<DeptKey, AsmData>;
/** 이 기관의 평가항목별 등급 (이름표에 있는 항목만). 평가 자료를 아직 받지 않았으면 null, 받았는데 없으면 빈 배열 */
export const asmOf = (k: DeptKey, id: string) => {
  if (!ASM[k].fetchedAt) return null;
  return Object.entries(ASM[k].items[id] ?? {}).filter(([code]) => ASM_ITEMS[code]).sort(([a], [b]) => a.localeCompare(b)).map(([code, grade]) => ({ code, name: ASM_ITEMS[code], grade }));
};
export const asmFetchedAt = (k: DeptKey) => ASM[k].fetchedAt;
