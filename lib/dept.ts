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

export type DeptKey = 'eye' | 'dental';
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
};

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

const RAW: Record<DeptKey, Dataset> = { eye: eyeRaw as Dataset, dental: dentalRaw as Dataset };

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
export const DEPT_KEYS: DeptKey[] = (['eye', 'dental'] as DeptKey[]).filter((k) => RAW[k].items.length > 0);
export const hasDept = (k: DeptKey) => DEPT_KEYS.includes(k);
