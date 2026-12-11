import raw from '../data/eye.json';
import overrideRaw from '../data/overrides.json';

export type Clinic = {
  id: string; name: string; type: string; typeCode: string;
  sidoCode: string; sido: string; sgguCode: string; sggu: string; dong: string | null;
  addr: string; tel: string | null; url: string | null; opened: string | null;
  doctors: number | null; x: number | null; y: number | null;
};

type Dataset = { source: string; fetchedAt: string; total: number; items: Clinic[] };
const data = raw as Dataset;

export const SITE_URL = 'https://www.clinicnearmap.com';
export const SITE_NAME = '근처 병원지도';
/** 정정 요청 연락처  */
export const CORRECTION_CONTACT = { label: 'marketing.brandpicker@gmail.com', href: 'mailto:marketing.brandpicker@gmail.com?subject=%5B%EA%B7%BC%EC%B2%98%20%EB%B3%91%EC%9B%90%EC%A7%80%EB%8F%84%5D%20%EC%A0%95%EC%A0%95%20%EC%9A%94%EC%B2%AD' };
export const SOURCE = data.source;
export const FETCHED_AT = data.fetchedAt; // YYYY-MM-DD
export type Override = { id: string; name: string; field: 'url' | 'dong'; value: string; date: string; note: string };
/** 정정 요청으로 바로잡은 내용 (공공데이터 원본 위에 덮어씀) */
export const OVERRIDES = (overrideRaw as { items: Override[] }).items;
const ovById = new Map(OVERRIDES.map((o) => [o.id, o]));
export const ALL = data.items.map((c) => {
  const o = ovById.get(c.id);
  return o ? { ...c, [o.field]: o.value } : c;
});

const HOSPITAL_TYPES = new Set(['상급종합', '종합병원', '병원']);

/** 의료법상 전문과목 '안과'를 명칭에 표시한 의원 */
export const isEyeClinic = (c: Clinic) => c.type === '의원' && c.name.includes('안과');
export const isHospital = (c: Clinic) => HOSPITAL_TYPES.has(c.type);
export const isOther = (c: Clinic) => !isEyeClinic(c) && !isHospital(c);

export type Group = { eye: Clinic[]; hospital: Clinic[]; other: Clinic[] };
export const group = (list: Clinic[]): Group => ({
  eye: list.filter(isEyeClinic),
  hospital: list.filter(isHospital),
  other: list.filter(isOther),
});

import regions from './regions.json';

type RegionMap = { sido: Record<string, { slug: string; name: string }>; sggu: Record<string, { slug: string; name: string }> };
const R = regions as RegionMap;

/** 안과의원이 이 수보다 적은 시군구는 따로 페이지를 만들지 않고 시도 페이지에 묶는다 */
export const MIN_EYE_FOR_PAGE = 3;

export type Sggu = { code: string; slug: string; name: string; fullName: string; items: Clinic[]; hasPage: boolean };
export type Sido = { code: string; slug: string; name: string; items: Clinic[]; sggus: Sggu[] };

const byCode = <T,>(list: Clinic[], key: (c: Clinic) => string) => {
  const m = new Map<string, Clinic[]>();
  for (const c of list) { const k = key(c); const a = m.get(k) ?? []; a.push(c); m.set(k, a); }
  return m;
};

let cache: Sido[] | null = null;
export function sidos(): Sido[] {
  if (cache) return cache;
  cache = [...byCode(ALL, (c) => c.sidoCode).entries()].map(([code, items]) => {
    const meta = R.sido[code] ?? { slug: code, name: items[0].sido };
    const groups = [...byCode(items, (c) => c.sgguCode).entries()];
    const single = groups.length === 1;
    const sggus = groups.map(([sc, list]) => {
      const m = R.sggu[sc] ?? { slug: sc, name: list[0].sggu };
      const fullName = m.name.includes(' ') ? m.name : `${meta.name} ${m.name}`;
      return { code: sc, slug: m.slug, name: m.name, fullName, items: list, hasPage: !single && list.filter(isEyeClinic).length >= MIN_EYE_FOR_PAGE };
    }).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    return { code, slug: meta.slug, name: meta.name, items, sggus };
  }).sort((a, b) => b.items.filter(isEyeClinic).length - a.items.filter(isEyeClinic).length);
  return cache;
}
export const sidoBySlug = (slug: string) => sidos().find((s) => s.slug === slug);
export const sgguPages = () => sidos().flatMap((s) => s.sggus.filter((g) => g.hasPage).map((g) => ({ sido: s, sggu: g })));
export const sgguPath = (s: Sido, g: Sggu) => `/eye/${s.slug}/${g.slug}`;
export const csvName = (s: Sido, g: Sggu) => `eye-${s.slug}-${g.slug}.csv`;

export const fmtDate = (d: string | null) => (d && d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : '');
export const year = (d: string | null) => (d ? Number(d.slice(0, 4)) : null);

export const asOfKo = () => {
  const [y, m, d] = FETCHED_AT.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`;
};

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
