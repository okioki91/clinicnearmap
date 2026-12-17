import eyeRaw from '../data/eye.json';
import dentalRaw from '../data/dental.json';
import overrideRaw from '../data/overrides.json';
import regions from './regions.json';

export type Clinic = {
  id: string; name: string; type: string; typeCode: string;
  sidoCode: string; sido: string; sgguCode: string; sggu: string; dong: string | null;
  addr: string; tel: string | null; url: string | null; opened: string | null;
  doctors: number | null; x: number | null; y: number | null;
};
type Dataset = { source: string; fetchedAt: string; total: number; items: Clinic[] };

export type Override = { id: string; name: string; field: 'url' | 'dong'; value: string; date: string; note: string };
/** 정정 요청으로 바로잡은 내용 (공공데이터 원본 위에 덮어씀) */
export const OVERRIDES = (overrideRaw as { items: Override[] }).items;
const ovById = new Map(OVERRIDES.map((o) => [o.id, o]));
const applyOverrides = (list: Clinic[]) => list.map((c) => { const o = ovById.get(c.id); return o ? { ...c, [o.field]: o.value } : c; });

const HOSPITAL_TYPES = new Set(['상급종합', '종합병원', '병원']);

export type DeptKey = 'eye' | 'dental' | 'ortho' | 'plastic' | 'korean' | 'internal' | 'peds' | 'ent' | 'derm';
/** 메뉴와 목록에 보이는 순서 */
const ORDER: DeptKey[] = ['eye', 'dental', 'ortho', 'plastic', 'korean', 'internal', 'peds', 'ent', 'derm'];
/** 받침에 맞는 조사: josa('한의원', '은', '는') → '은' */
export const josa = (w: string, a: string, b: string) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
/** 진료과마다 다른 분류 기준과 문구 */
export type DeptCfg = {
  key: DeptKey; slug: string; name: string;
  main: string; mainDef: string; isMain: (c: Clinic) => boolean;
  hosp: string; hospCol: string; hospCaption: string; hospDef: string; isHosp: (c: Clinic) => boolean;
  other: string; otherDesc: string;
};
export const DEPTS: Record<DeptKey, DeptCfg> = {
  eye: {
    key: 'eye', slug: 'eye', name: '안과',
    main: '안과의원', mainDef: '의료기관 이름에 전문과목 ‘안과’를 표시한 의원',
    isMain: (c) => c.type === '의원' && c.name.includes('안과'),
    hosp: '안과 진료 병원', hospCol: '병원급(안과 진료)', hospCaption: '안과 진료과목이 있는 병원급 의료기관',
    hospDef: '상급종합병원, 종합병원, 병원 가운데 안과 진료과목이 등록된 곳',
    isHosp: (c) => HOSPITAL_TYPES.has(c.type),
    other: '안과를 진료과목으로 함께 등록한 기타 기관',
    otherDesc: '이름에 안과를 표시하지 않았지만 진료과목 목록에 안과가 들어 있는 의원 등입니다. 안과 진료를 실제로 하는지는 기관에 확인하세요.',
  },
  dental: {
    key: 'dental', slug: 'dental', name: '치과',
    main: '치과의원', mainDef: '의료법상 종별이 치과의원인 곳',
    isMain: (c) => c.type === '치과의원',
    hosp: '치과병원·병원급 치과', hospCol: '치과병원·병원급', hospCaption: '치과병원과 치과 진료과목이 있는 병원급 의료기관',
    hospDef: '치과병원, 그리고 상급종합병원·종합병원·병원 가운데 치과 진료과목이 등록된 곳',
    isHosp: (c) => c.type === '치과병원' || HOSPITAL_TYPES.has(c.type),
    other: '치과 진료과목을 함께 등록한 기타 기관',
    otherDesc: '보건소, 요양병원, 의원 등 치과 진료과목이 등록된 그 밖의 기관입니다. 치과 진료를 실제로 하는지는 기관에 확인하세요.',
  },
  ortho: {
    key: 'ortho', slug: 'orthopedics', name: '정형외과',
    main: '정형외과의원', mainDef: '의료기관 이름에 전문과목 ‘정형외과’를 표시한 의원',
    isMain: (c) => c.type === '의원' && c.name.includes('정형외과'),
    hosp: '정형외과 진료 병원', hospCol: '병원급(정형외과 진료)', hospCaption: '정형외과 진료과목이 있는 병원급 의료기관',
    hospDef: '상급종합병원, 종합병원, 병원 가운데 정형외과 진료과목이 등록된 곳',
    isHosp: (c) => HOSPITAL_TYPES.has(c.type),
    other: '정형외과를 진료과목으로 함께 등록한 기타 기관',
    otherDesc: '이름에 정형외과를 표시하지 않았지만 진료과목 목록에 정형외과가 들어 있는 의원, 요양병원 등입니다. 정형외과 진료를 실제로 하는지는 기관에 확인하세요.',
  },
  plastic: {
    key: 'plastic', slug: 'plastic-surgery', name: '성형외과',
    main: '성형외과의원', mainDef: '의료기관 이름에 전문과목 ‘성형외과’를 표시한 의원',
    isMain: (c) => c.type === '의원' && c.name.includes('성형외과'),
    hosp: '성형외과 진료 병원', hospCol: '병원급(성형외과 진료)', hospCaption: '성형외과 진료과목이 있는 병원급 의료기관',
    hospDef: '상급종합병원, 종합병원, 병원 가운데 성형외과 진료과목이 등록된 곳',
    isHosp: (c) => HOSPITAL_TYPES.has(c.type),
    other: '성형외과를 진료과목으로 함께 등록한 기타 기관',
    otherDesc: '이름에 성형외과를 표시하지 않았지만 진료과목 목록에 성형외과가 들어 있는 의원 등입니다. 이름에 ‘성형외과’를 쓸 수 있는 곳은 성형외과 전문의가 개설한 의원입니다. 진료 내용은 기관에 확인하세요.',
  },
  korean: {
    key: 'korean', slug: 'korean-medicine', name: '한의원',
    main: '한의원', mainDef: '의료법상 종별이 한의원인 곳',
    isMain: (c) => c.type === '한의원',
    hosp: '한방병원', hospCol: '한방병원', hospCaption: '한방병원',
    hospDef: '의료법상 종별이 한방병원인 곳',
    isHosp: (c) => c.type === '한방병원',
    other: '기타 기관',
    otherDesc: '한의원과 한방병원이 아닌 그 밖의 기관입니다.',
  },
  internal: {
    key: 'internal', slug: 'internal-medicine', name: '내과',
    main: '내과의원', mainDef: '의료기관 이름에 전문과목 ‘내과’를 표시한 의원',
    isMain: (c) => c.type === '의원' && c.name.includes('내과'),
    hosp: '내과 진료 병원', hospCol: '병원급(내과 진료)', hospCaption: '내과 진료과목이 있는 병원급 의료기관',
    hospDef: '상급종합병원, 종합병원, 병원 가운데 내과 진료과목이 등록된 곳',
    isHosp: (c) => HOSPITAL_TYPES.has(c.type),
    other: '내과를 진료과목으로 함께 등록한 기타 기관',
    otherDesc: '이름에 내과를 표시하지 않았지만 진료과목 목록에 내과가 들어 있는 의원, 요양병원 등입니다. 내과 진료를 실제로 하는지는 기관에 확인하세요.',
  },
  peds: {
    key: 'peds', slug: 'pediatrics', name: '소아청소년과',
    main: '소아청소년과의원', mainDef: '의료기관 이름에 전문과목 ‘소아청소년과’(예전 이름 ‘소아과’ 포함)를 표시한 의원',
    isMain: (c) => c.type === '의원' && (c.name.includes('소아청소년과') || c.name.includes('소아과')),
    hosp: '소아청소년과 진료 병원', hospCol: '병원급(소아청소년과 진료)', hospCaption: '소아청소년과 진료과목이 있는 병원급 의료기관',
    hospDef: '상급종합병원, 종합병원, 병원 가운데 소아청소년과 진료과목이 등록된 곳',
    isHosp: (c) => HOSPITAL_TYPES.has(c.type),
    other: '소아청소년과를 진료과목으로 함께 등록한 기타 기관',
    otherDesc: '이름에 소아청소년과를 표시하지 않았지만 진료과목 목록에 소아청소년과가 들어 있는 의원, 요양병원 등입니다. 소아청소년과 진료를 실제로 하는지는 기관에 확인하세요.',
  },
  ent: {
    key: 'ent', slug: 'ent', name: '이비인후과',
    main: '이비인후과의원', mainDef: '의료기관 이름에 전문과목 ‘이비인후과’를 표시한 의원',
    isMain: (c) => c.type === '의원' && c.name.includes('이비인후과'),
    hosp: '이비인후과 진료 병원', hospCol: '병원급(이비인후과 진료)', hospCaption: '이비인후과 진료과목이 있는 병원급 의료기관',
    hospDef: '상급종합병원, 종합병원, 병원 가운데 이비인후과 진료과목이 등록된 곳',
    isHosp: (c) => HOSPITAL_TYPES.has(c.type),
    other: '이비인후과를 진료과목으로 함께 등록한 기타 기관',
    otherDesc: '이름에 이비인후과를 표시하지 않았지만 진료과목 목록에 이비인후과가 들어 있는 의원, 요양병원 등입니다. 이비인후과 진료를 실제로 하는지는 기관에 확인하세요.',
  },
  derm: {
    key: 'derm', slug: 'dermatology', name: '피부과',
    main: '피부과의원', mainDef: '의료기관 이름에 전문과목 ‘피부과’를 표시한 의원',
    isMain: (c) => c.type === '의원' && c.name.includes('피부과'),
    hosp: '피부과 진료 병원', hospCol: '병원급(피부과 진료)', hospCaption: '피부과 진료과목이 있는 병원급 의료기관',
    hospDef: '상급종합병원, 종합병원, 병원 가운데 피부과 진료과목이 등록된 곳',
    isHosp: (c) => HOSPITAL_TYPES.has(c.type),
    other: '피부과를 진료과목으로 함께 등록한 기타 기관',
    otherDesc: '이름에 피부과를 표시하지 않았지만 진료과목 목록에 피부과가 들어 있는 의원, 요양병원 등입니다. 피부과 진료를 실제로 하는지는 기관에 확인하세요.',
  },
};

/** '안과 의료기관'처럼 진료과의 기관 전체를 부르는 말 (한의원은 '한방 의료기관') */
export const orgsOf = (c: DeptCfg) => (c.key === 'korean' ? '한방 의료기관' : `${c.name} 의료기관`);
export type Group = { main: Clinic[]; hospital: Clinic[]; other: Clinic[] };
type RegionMap = { sido: Record<string, { slug: string; name: string }>; sggu: Record<string, { slug: string; name: string }> };
const R = regions as RegionMap;

/** 주력 의원이 이 수보다 적은 시군구는 따로 페이지를 만들지 않고 시도 페이지에 묶는다 */
export const MIN_FOR_PAGE = 3;

export type Sggu = { code: string; slug: string; name: string; fullName: string; items: Clinic[]; hasPage: boolean };
export type Sido = { code: string; slug: string; name: string; items: Clinic[]; sggus: Sggu[] };

const byCode = (list: Clinic[], key: (c: Clinic) => string) => {
  const m = new Map<string, Clinic[]>();
  for (const c of list) { const k = key(c); const a = m.get(k) ?? []; a.push(c); m.set(k, a); }
  return m;
};

// 새로 더한 진료과의 큰 JSON은 require 로 불러 형태만 지정한다 (import 하면 타입 검사가 매우 느려진다)
/* eslint-disable @typescript-eslint/no-require-imports */
const orthoRaw: unknown = require('../data/ortho.json');
const plasticRaw: unknown = require('../data/plastic.json');
const koreanRaw: unknown = require('../data/korean.json');
const internalRaw: unknown = require('../data/internal.json');
const pedsRaw: unknown = require('../data/peds.json');
const entRaw: unknown = require('../data/ent.json');
const dermRaw: unknown = require('../data/derm.json');
/* eslint-enable @typescript-eslint/no-require-imports */
const RAW: Record<DeptKey, Dataset> = { eye: eyeRaw as Dataset, dental: dentalRaw as Dataset, ortho: orthoRaw as Dataset, plastic: plasticRaw as Dataset, korean: koreanRaw as Dataset, internal: internalRaw as Dataset, peds: pedsRaw as Dataset, ent: entRaw as Dataset, derm: dermRaw as Dataset };

export type Dept = ReturnType<typeof make>;
function make(cfg: DeptCfg) {
  const data = RAW[cfg.key];
  const ALL = applyOverrides(data.items);
  const isOther = (c: Clinic) => !cfg.isMain(c) && !cfg.isHosp(c);
  const group = (list: Clinic[]): Group => ({ main: list.filter(cfg.isMain), hospital: list.filter(cfg.isHosp), other: list.filter(isOther) });
  let cache: Sido[] | null = null;
  const sidos = (): Sido[] => {
    if (cache) return cache;
    cache = [...byCode(ALL, (c) => c.sidoCode).entries()].map(([code, items]) => {
      const meta = R.sido[code] ?? { slug: code, name: items[0].sido };
      const groups = [...byCode(items, (c) => c.sgguCode).entries()];
      const single = groups.length === 1;
      const sggus = groups.map(([sc, list]) => {
        const m = R.sggu[sc] ?? { slug: sc, name: list[0].sggu };
        const fullName = m.name.includes(' ') ? m.name : `${meta.name} ${m.name}`;
        return { code: sc, slug: m.slug, name: m.name, fullName, items: list, hasPage: !single && list.filter(cfg.isMain).length >= MIN_FOR_PAGE };
      }).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
      return { code, slug: meta.slug, name: meta.name, items, sggus };
    }).sort((a, b) => b.items.filter(cfg.isMain).length - a.items.filter(cfg.isMain).length);
    return cache;
  };
  const [y, m, d] = data.fetchedAt.split('-').map(Number);
  return {
    cfg, ALL, SOURCE: data.source, FETCHED_AT: data.fetchedAt, asOfKo: () => `${y}년 ${m}월 ${d}일`,
    group, sidos,
    sidoBySlug: (slug: string) => sidos().find((s) => s.slug === slug),
    sgguPages: () => sidos().flatMap((s) => s.sggus.filter((g) => g.hasPage).map((g) => ({ sido: s, sggu: g }))),
    sidoPath: (s: Sido) => `/${cfg.slug}/${s.slug}`,
    sgguPath: (s: Sido, g: Sggu) => `/${cfg.slug}/${s.slug}/${g.slug}`,
    csvName: (s: Sido, g: Sggu) => `${cfg.slug}-${s.slug}-${g.slug}.csv`,
  };
}

const cacheD = new Map<DeptKey, Dept>();
export const dept = (k: DeptKey): Dept => { if (!cacheD.has(k)) cacheD.set(k, make(DEPTS[k])); return cacheD.get(k)!; };
/** 데이터가 들어온 진료과만 (처음 받기 전에는 메뉴·사이트맵에서 숨김) */
export const DEPT_KEYS: DeptKey[] = ORDER.filter((k) => RAW[k].items.length > 0);
export const hasDept = (k: DeptKey) => DEPT_KEYS.includes(k);
