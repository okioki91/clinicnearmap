import eyeRaw from '../data/nonpay.json';
import dentalRaw from '../data/nonpay-dental.json';
import { dept, type Clinic, type DeptKey } from './dept';

export type NpItem = { g: string; code: string; name: string; amt: number; from: string };
type NpData = {
  source: string; fetchedAt: string; targets: number; failed: string[];
  groups: { key: string; label: string }[];
  hospitals: Record<string, { url: string | null; items: NpItem[] }>;
};
/* eslint-disable @typescript-eslint/no-require-imports */
const RAW: Record<DeptKey, NpData> = {
  eye: eyeRaw as NpData, dental: dentalRaw as unknown as NpData,
  ortho: require('../data/nonpay-ortho.json') as NpData, plastic: require('../data/nonpay-plastic.json') as NpData, korean: require('../data/nonpay-korean.json') as NpData,
  internal: require('../data/nonpay-internal.json') as NpData, peds: require('../data/nonpay-peds.json') as NpData, ent: require('../data/nonpay-ent.json') as NpData, derm: require('../data/nonpay-derm.json') as NpData,
};
/* eslint-enable @typescript-eslint/no-require-imports */
export const npMeta = (k: DeptKey) => ({ source: RAW[k].source, fetchedAt: RAW[k].fetchedAt, targets: RAW[k].targets });
/** 심평원 누리집의 깊은 주소는 세션이 없으면 오류가 나서 첫 화면으로 연결하고 메뉴 경로를 글로 적는다 */
export const HIRA_NPAY_URL = 'https://www.hira.or.kr/';
export const HIRA_NPAY_PATH = '조회·신청 > 비급여 진료비 정보';

/** 심평원 비급여 항목코드상의 공식 분류명 (getNonPaymentItemCodeList2 기준) */
const OFFICIAL: Record<string, { code: string; name: string }> = {
  lasik: { code: '2Z9610001', name: '시력교정술료 / 레이저각막절삭성형술(라식)' },
  lasek: { code: '2Z9620001', name: '시력교정술료 / 레이저각막상피절삭성형술(라섹)' },
  'premium-iol': { code: '1992A080', name: '치료재료 / 조절성 인공수정체' },
  'ortho-k': { code: '1992B010', name: '보장구 / 굴절교정렌즈' },
  cxl: { code: 'SZ6690000', name: '처치 및 수술료(감각기) / 각막교차결합술' },
  oct: { code: 'EZ7960000', name: '기능 검사료(시기능검사) / 안구광학단층촬영' },
  'corneal-topography': { code: 'EZ7980000', name: '기능 검사료(시기능검사) / 각막단층촬영' },
  biometry: { code: '1023E010', name: '기능 검사료(시기능검사) / 눈의 계측검사[편측]' },
  'tear-lipid': { code: 'EZ7990000', name: '기능 검사료(시기능검사) / 간섭에 의한 눈물 지질층 두께 측정' },
  'eye-ultrasound': { code: 'EB4110001', name: '초음파검사료(진단초음파) / 두경부-안 초음파 / 안구' },
  'serum-drops': { code: 'SZ6660000', name: '처치 및 수술료(감각기) / 안약치료 / 자가혈청' },
  implant: { code: '1180Z010', name: '치과의 보철료 / 치과임플란트(1치당)' },
  crown: { code: '1180Z020', name: '치과의 보철료 / 크라운' },
  inlay: { code: '1100Z010', name: '치과 처치·수술료 / 인레이(Inlay) 및 온레이(Onlay) 간접충전(금 등을 사용한 충전치료) - 인레이' },
  onlay: { code: '1100Z020', name: '치과 처치·수술료 / 인레이(Inlay) 및 온레이(Onlay) 간접충전(금 등을 사용한 충전치료) - 온레이' },
  resin: { code: '1100Z030', name: '치과 처치·수술료 / 광중합형 복합레진 충전' },
  scaling: { code: '1100Z040', name: '치과 처치·수술료 / 치석제거' },
  'post-core': { code: '1100Z070', name: '치과 처치·수술료 / 보철물 장착을 위한 전단계로 실시하는 Post Core' },
  'tooth-transplant': { code: '1100Z050', name: '치과 처치·수술료 / 자가치아 이식술' },
  'manual-therapy': { code: '1070Z050', name: '이학요법료 / 도수치료' },
  eswt: { code: '1091B020', name: '처치 및 수술료(근골) / 체외충격파치료[근골격계질환]' },
  prolotherapy: { code: '1070Z060', name: '이학요법료 / 증식치료' },
  neuroplasty: { code: '1091K020', name: '처치 및 수술료(신경) / 경피적 경막외강 신경성형술' },
  'mri-lumbar': { code: '1032A320', name: '자기공명영상진단료(MRI-기본검사) / 척추-요천추' },
  'mri-cervical': { code: '1032A300', name: '자기공명영상진단료(MRI-기본검사) / 척추-경추' },
  'mri-knee': { code: '1032A450', name: '자기공명영상진단료(MRI-기본검사) / 근골격계-슬관절' },
  'mri-shoulder': { code: '1032A400', name: '자기공명영상진단료(MRI-기본검사) / 근골격계-견관절' },
  'joint-ultrasound': { code: '1025B600', name: '초음파검사료(진단초음파) / 근골격, 연부-관절 초음파' },
  chuna: { code: '1140Z020', name: '한방 시술 및 처치료 / 추나요법' },
  yakchim: { code: '1140Z010', name: '한방 시술 및 처치료 / 약침술' },
  'hanbang-pt': { code: '1140Z030', name: '한방 시술 및 처치료 / 한방물리요법' },
  sasang: { code: '1130Z020', name: '한방 검사료 / 사상체질검사' },
  thermography: { code: '1130Z050', name: '한방 검사료 / 경피온열검사' },
};

const MSD = 'MSD 매뉴얼 일반인용';
/** 항목 설명: 공신력 있는 출처의 내용을 요약하고 출처를 단다. 출처를 찾지 못한 항목은 설명 없이 공식 분류명만 보여 준다. */
const INFO: Record<string, { desc: string; src: string; url: string }> = {
  lasik: { desc: '얇은 각막 판을 만든 뒤 엑시머 레이저로 그 아래 각막 조직을 깎아 모양을 바꾸는 수술로, 근시·원시·난시 교정에 쓰입니다.', src: `${MSD} 「굴절 이상의 수술」`, url: 'https://www.msdmanuals.com/ko/home/눈-장애/굴절-장애/굴절-이상의-수술' },
  lasek: { desc: 'MSD 매뉴얼에는 라섹 항목이 따로 없고, 비슷한 표면 절삭 수술인 PRK를 각막 판을 만들지 않고 각막 표면 세포를 먼저 제거한 뒤 레이저로 각막을 다듬는 수술로 설명합니다.', src: `${MSD} 「굴절 이상의 수술」`, url: 'https://www.msdmanuals.com/ko/home/눈-장애/굴절-장애/굴절-이상의-수술' },
  'premium-iol': { desc: '백내장 수술에서 넣는 인공 렌즈 가운데 다초점 렌즈와 난시를 교정하는 렌즈가 있으며, 수술 뒤 안경이 필요한 정도를 줄일 수 있다고 설명됩니다. 제품마다 가격이 다릅니다.', src: `${MSD} 「백내장」`, url: 'https://www.msdmanuals.com/ko/home/눈-장애/백내장/백내장' },
  'ortho-k': { desc: '드림렌즈의 정확한 명칭은 각막교정렌즈이며, 자는 동안 착용해 각막 모양을 바꿔 근시와 난시를 교정하는 렌즈입니다.', src: '질병관리청 국가건강정보포털 「드림렌즈의 효과와 부작용」', url: 'https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoYouthView.do?cntnts_sn=6621' },
  cxl: { desc: '자외선으로 각막 콜라겐의 교차결합을 일으켜 각막을 강화하는 치료로, 초기 원추각막의 진행을 막는 데 쓰인다고 설명됩니다.', src: `${MSD} 「원추 각막」`, url: 'https://www.msdmanuals.com/ko/home/눈-장애/각막-장애/원추-각막' },
  oct: { desc: '음파 대신 빛을 이용해 시신경, 망막, 맥락막 등 눈 뒤쪽 구조의 고해상도 영상을 얻는 검사입니다.', src: `${MSD} 「눈 장애 검사」`, url: 'https://www.msdmanuals.com/ko/home/눈-장애/눈의-장애-진단/눈-장애-검사' },
  'eye-ultrasound': { desc: '눈에 보낸 음파가 반사되는 것을 이용해 눈 안쪽의 영상을 만드는 검사입니다.', src: `${MSD} 「눈 장애 검사」`, url: 'https://www.msdmanuals.com/ko/home/눈-장애/눈의-장애-진단/눈-장애-검사' },
};

export type PriceRow = { clinic: Clinic; items: NpItem[]; min: number; max: number; url: string | null };
export type Stat = { n: number; min: number; median: number; max: number };
export type PriceGroup = { key: string; label: string; official?: { code: string; name: string }; info?: { desc: string; src: string; url: string }; rows: PriceRow[]; stat: Stat | null };

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
/** 기관마다 해당 항목의 최저가 하나를 대표값으로 삼아 통계를 낸다 (제품이 많은 기관이 통계를 끌고 가지 않도록) */
export const statOf = (rows: PriceRow[]): Stat | null =>
  rows.length ? { n: rows.length, min: Math.min(...rows.map((r) => r.min)), median: median(rows.map((r) => r.min)), max: Math.max(...rows.map((r) => r.max)) } : null;

const cache = new Map<DeptKey, PriceGroup[]>();
export function priceGroups(k: DeptKey = 'eye'): PriceGroup[] {
  if (cache.has(k)) return cache.get(k)!;
  const data = RAW[k];
  const byId = new Map(dept(k).ALL.map((c) => [c.id, c]));
  const out = data.groups.map(({ key, label }) => {
    const rows: PriceRow[] = [];
    for (const [id, h] of Object.entries(data.hospitals)) {
      const clinic = byId.get(id); if (!clinic) continue;
      const items = h.items.filter((x) => x.g === key);
      if (!items.length) continue;
      const amts = items.map((x) => x.amt);
      rows.push({ clinic, items, min: Math.min(...amts), max: Math.max(...amts), url: h.url });
    }
    rows.sort((a, b) => a.clinic.sidoCode.localeCompare(b.clinic.sidoCode) || a.clinic.name.localeCompare(b.clinic.name, 'ko'));
    return { key, label, official: OFFICIAL[key], info: INFO[key], rows, stat: statOf(rows) };
  }).filter((g) => g.rows.length > 0);
  cache.set(k, out);
  return out;
}
export const priceGroup = (k: DeptKey, key: string) => priceGroups(k).find((g) => g.key === key);

/** 시군구 페이지가 있으면 그 경로, 없으면 시도 경로 */
export function areaHref(k: DeptKey, c: Clinic) {
  const D = dept(k);
  const s = D.sidos().find((x) => x.code === c.sidoCode);
  if (!s) return `/${D.cfg.slug}`;
  const p = D.sgguPages().find((x) => x.sido.code === c.sidoCode && x.sggu.code === c.sgguCode);
  return p ? D.sgguPath(p.sido, p.sggu) : D.sidoPath(s);
}

/** 특정 기관 목록(시군구 등)에 걸린 비급여 가격 */
export const pricesFor = (k: DeptKey, ids: Set<string>) =>
  priceGroups(k).map((g) => ({ ...g, rows: g.rows.filter((r) => ids.has(r.clinic.id)) })).filter((g) => g.rows.length > 0);

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
export const fmtFrom = (d: string) => (d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : d);

/** 시도별 비급여 페이지: 금액을 공개한 기관이 이 수 이상인 시도만 만든다 (얇은 페이지 방지) */
export const MIN_PRICE_SIDO = 5;
/** 시도별 비급여 페이지를 여는 진료과 */
export const PRICE_SIDO_DEPTS: DeptKey[] = ['eye'];
export function priceSidos(k: DeptKey) {
  if (!PRICE_SIDO_DEPTS.includes(k)) return [];
  const keys = new Set(priceGroups(k).map((g) => g.key));
  return dept(k).sidos().flatMap((s) => {
    if (keys.has(s.slug)) return []; // 항목 주소와 겹치면 만들지 않는다
    const groups = priceGroups(k).map((g) => ({ ...g, rows: g.rows.filter((r) => r.clinic.sidoCode === s.code) }))
      .filter((g) => g.rows.length > 0).map((g) => ({ ...g, national: g.stat!, stat: statOf(g.rows) }));
    const ids = new Set(groups.flatMap((g) => g.rows.map((r) => r.clinic.id)));
    return ids.size >= MIN_PRICE_SIDO ? [{ sido: s, groups, hospitals: ids.size }] : [];
  });
}
export const priceSido = (k: DeptKey, slug: string) => priceSidos(k).find((x) => x.sido.slug === slug);
export const priceSidoPath = (k: DeptKey, slug: string) => `/${dept(k).cfg.slug}/price/${slug}`;
