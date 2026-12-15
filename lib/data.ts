import { DEPTS, OVERRIDES, dept, type Clinic, type Override, type Sggu, type Sido } from './dept';
export { OVERRIDES };
export type { Clinic, Override, Sggu, Sido };

/** 안과 전용 이전 API (홈, 통계, 비급여 페이지에서 사용) */
const E = dept('eye');

export const SITE_URL = 'https://www.clinicnearmap.com';
export const SITE_NAME = '근처 병원 찾기';
/** 정정 요청 연락처  */
export const CORRECTION_CONTACT = { label: 'marketing.brandpicker@gmail.com', href: 'mailto:marketing.brandpicker@gmail.com?subject=%5B%EA%B7%BC%EC%B2%98%20%EB%B3%91%EC%9B%90%20%EC%B0%BE%EA%B8%B0%5D%20%EC%A0%95%EC%A0%95%20%EC%9A%94%EC%B2%AD' };
export const SOURCE = E.SOURCE;
export const FETCHED_AT = E.FETCHED_AT; // YYYY-MM-DD
export const ALL = E.ALL;
export const isEyeClinic = DEPTS.eye.isMain;
export const isHospital = DEPTS.eye.isHosp;
export type Group = { eye: Clinic[]; hospital: Clinic[]; other: Clinic[] };
export const group = (list: Clinic[]): Group => { const g = E.group(list); return { eye: g.main, hospital: g.hospital, other: g.other }; };
export const sidos = E.sidos;
export const sidoBySlug = E.sidoBySlug;
export const sgguPages = E.sgguPages;
export const sgguPath = E.sgguPath;
export const csvName = E.csvName;

export const fmtDate = (d: string | null) => (d && d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : '');
export const year = (d: string | null) => (d ? Number(d.slice(0, 4)) : null);

export const asOfKo = E.asOfKo;

export function toCsv(list: Clinic[]) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['기관명', '종별', '시도', '시군구', '읍면동', '주소', '전화', '개설일', '의사수'];
  const rows = list.map((c) => [c.name, c.type, c.sido, c.sggu, c.dong, c.addr, c.tel, fmtDate(c.opened), c.doctors].map(esc).join(','));
  return '﻿' + [head.join(','), ...rows].join('\n');
}
export const SEOUL_CODE = '110000';

/** 공공데이터의 홈페이지 주소는 http:// 없이 들어온 경우가 있어 절대주소로 맞춘다 */
export const homeUrl = (u?: string | null): string | undefined => {
  const s = (u ?? '').trim();
  if (!s || !s.includes('.') || /\s/.test(s)) return undefined;
  return /^https?:\/\//i.test(s) ? s : `http://${s.replace(/^\/+/, '')}`;
};

/** 사이트를 만들고 운영하는 곳. 구조화 데이터의 발행처와 '만든 방법' 페이지에서 쓴다. */
export const MAKER = { name: 'GEO AI Office', brand: '브랜드픽커', label: '브랜드픽커 | GEO AI Office', url: 'https://geoaioffice.com', id: 'https://geoaioffice.com/#organization' };

/** 데이터세트 구조화 데이터에 공통으로 넣는 값: 원자료를 만든 곳(creator)과 이 사이트에서 정리해 펴낸 곳(publisher) */
export const DATASET_ORG = {
  creator: { '@type': 'Organization', name: '건강보험심사평가원', url: 'https://www.hira.or.kr' },
  publisher: { '@type': 'Organization', '@id': MAKER.id, name: MAKER.label, alternateName: [MAKER.name, MAKER.brand], url: MAKER.url },
};
