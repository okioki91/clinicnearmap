// 색인 정리: 주소·전화 말고는 보여 줄 정보가 없는 병원 상세 페이지는 검색 결과에서 뺀다 (noindex, 사이트맵 제외).
// 페이지는 그대로 열린다. 진료시간·다빈도 질병·비급여 금액 중 하나라도 생기면 다음 배포 때 자동으로 다시 색인 대상이 된다.
import { detailOf, primaryClinicSlugs, clinicBySlug } from './clinic';
import type { Clinic, DeptKey } from './dept';
import { hoursRaw } from './hours';
import { priceGroups } from './nonpay';

const priced = new Map<DeptKey, Set<string>>();
const pricedIn = (k: DeptKey) => {
  if (!priced.has(k)) priced.set(k, new Set(priceGroups(k).flatMap((g) => g.rows.map((r) => r.clinic.id))));
  return priced.get(k)!;
};

/** 진료시간, 다빈도 질병, 비급여 금액이 모두 없는 기관 */
export const isThinClinic = (k: DeptKey, c: Clinic) =>
  !hoursRaw(c.id) && !(detailOf(k, c.id)?.top?.list?.length) && !pricedIn(k).has(c.id);

/** 사이트맵에 넣을 상세 페이지 (대표 주소이면서 정보가 있는 곳) */
export const indexableClinicSlugs = (k: DeptKey) =>
  primaryClinicSlugs(k).filter((s) => { const c = clinicBySlug(k, s); return c && !isThinClinic(k, c); });
