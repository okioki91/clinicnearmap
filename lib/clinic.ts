import slugsEye from '../data/slugs-eye.json';
import slugsDental from '../data/slugs-dental.json';
import detailEye from '../data/detail-eye.json';
import detailDental from '../data/detail-dental.json';
import changesEye from '../data/changes-eye.json';
import changesDental from '../data/changes-dental.json';
import pharmEye from '../data/pharmacy-eye.json';
import pharmDental from '../data/pharmacy-dental.json';
import { OVERRIDES, dept, type Clinic, type DeptKey } from './dept';
import { hoursChanges } from './hours';

export type Detail = {
  sdr?: { n: string; c: number }[];
  fac?: { beds: number; hi: number; std: number; op: number; er: number; icu: number; org: string | null; zip: string | null };
  eq?: { n: string; c: number }[];
  spcl?: string[];
};
type DetailData = { source: string; fetchedAt: string; targets: number; checked: number; items: Record<string, Detail>; checkedIds: string[] };
type Change = { id: string; date: string; field: string; from: string | number | null; to: string | number | null };

const SLUGS: Record<DeptKey, Record<string, string>> = { eye: slugsEye as Record<string, string>, dental: slugsDental as Record<string, string> };
const DETAIL: Record<DeptKey, DetailData> = { eye: detailEye as unknown as DetailData, dental: detailDental as unknown as DetailData };
const CHANGES: Record<DeptKey, Change[]> = { eye: (changesEye as { items: Change[] }).items, dental: (changesDental as { items: Change[] }).items };

/** 상세 페이지 경로(app/<과>/clinic)가 만들어진 진료과 */
export const HAS_CLINIC_PAGES: DeptKey[] = ['eye'];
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
export const clinicBySlug = (k: DeptKey, slug: string) => index(k).get(slug);

export const detailOf = (k: DeptKey, id: string): Detail | null => DETAIL[k].items[id] ?? null;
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

export type Pharmacy = { n: string; a: string | null; t: string | null; d: number; h: Record<string, string> };
type PharmData = { source: string; fetchedAt: string; radius: number; items: Record<string, { total: number; list: Pharmacy[] }> };
const PHARM: Record<DeptKey, PharmData> = { eye: pharmEye as unknown as PharmData, dental: pharmDental as unknown as PharmData };
/** 기관 300m 안 약국 (가까운 순). 아직 받지 않았으면 null */
export const pharmaciesOf = (k: DeptKey, id: string) => PHARM[k].items[id] ?? null;
export const pharmMeta = (k: DeptKey) => ({ fetchedAt: PHARM[k].fetchedAt, radius: PHARM[k].radius });
