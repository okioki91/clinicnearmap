import raw from '../data/eye.json';

export type Clinic = {
  id: string; name: string; type: string; typeCode: string;
  sidoCode: string; sido: string; sgguCode: string; sggu: string; dong: string | null;
  addr: string; tel: string | null; url: string | null; opened: string | null;
  doctors: number | null; x: number | null; y: number | null;
};

type Dataset = { source: string; fetchedAt: string; total: number; items: Clinic[] };
const data = raw as Dataset;

export const SITE_URL = 'https://www.clinicnearmap.com';
export const SITE_NAME = '클리닉니어맵';
export const SOURCE = data.source;
export const FETCHED_AT = data.fetchedAt; // YYYY-MM-DD
export const ALL = data.items;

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

export const SEOUL_CODE = '110000';
export const SEOUL_GU: Record<string, string> = {
  '110001': 'gangnam-gu', '110002': 'gangdong-gu', '110003': 'gangseo-gu', '110004': 'gwanak-gu',
  '110005': 'guro-gu', '110006': 'dobong-gu', '110007': 'dongdaemun-gu', '110008': 'dongjak-gu',
  '110009': 'mapo-gu', '110010': 'seodaemun-gu', '110011': 'seongdong-gu', '110012': 'seongbuk-gu',
  '110013': 'yeongdeungpo-gu', '110014': 'yongsan-gu', '110015': 'eunpyeong-gu', '110016': 'jongno-gu',
  '110017': 'jung-gu', '110018': 'songpa-gu', '110019': 'jungnang-gu', '110020': 'yangcheon-gu',
  '110021': 'seocho-gu', '110022': 'nowon-gu', '110023': 'gwangjin-gu', '110024': 'gangbuk-gu',
  '110025': 'geumcheon-gu',
};

export const seoul = () => ALL.filter((c) => c.sidoCode === SEOUL_CODE);

export type Gu = { code: string; slug: string; name: string; items: Clinic[] };
export const seoulGus = (): Gu[] =>
  Object.entries(SEOUL_GU).map(([code, slug]) => {
    const items = ALL.filter((c) => c.sgguCode === code);
    return { code, slug, name: items[0]?.sggu ?? slug, items };
  });
export const guBySlug = (slug: string) => seoulGus().find((g) => g.slug === slug);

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
