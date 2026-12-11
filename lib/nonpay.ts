import raw from '../data/nonpay.json';
import { ALL, sidos, sgguPages, sgguPath, type Clinic } from './data';

export type NpItem = { g: string; code: string; name: string; amt: number; from: string };
type NpData = {
  source: string; fetchedAt: string; targets: number; failed: string[];
  groups: { key: string; label: string }[];
  hospitals: Record<string, { url: string | null; items: NpItem[] }>;
};
const data = raw as NpData;

export const NP_SOURCE = data.source;
export const NP_FETCHED_AT = data.fetchedAt;
export const NP_TARGETS = data.targets;
export const HIRA_NPAY_URL = 'https://www.hira.or.kr/re/diag/getNpayInfoList.do?pgmid=HIRAA030009000000';

/** 항목별 설명 (중립적 정의만, 효과나 권유 문구 없음) */
const DESC: Record<string, string> = {
  lasik: '각막 절편을 만든 뒤 레이저로 각막을 깎아 굴절을 교정하는 시력교정술입니다.',
  lasek: '각막 상피를 벗겨 낸 뒤 레이저로 각막을 깎아 굴절을 교정하는 시력교정술입니다.',
  'premium-iol': '백내장 수술 등에서 넣는 인공수정체 가운데 다초점·난시교정 기능이 있어 비급여로 분류되는 치료재료입니다. 제품마다 가격이 다릅니다.',
  'ortho-k': '잠자는 동안 착용해 각막 모양을 일시적으로 바꾸는 굴절교정용 콘택트렌즈입니다.',
  cxl: '리보플라빈과 자외선으로 각막 콜라겐의 결합을 강화하는 시술입니다.',
  oct: '빛을 이용해 망막과 시신경 등 눈 속 구조의 단면을 촬영하는 검사입니다.',
  'corneal-topography': '각막의 모양과 두께를 단층으로 촬영하는 검사입니다.',
  biometry: '안구 길이 등 눈의 크기를 재는 검사로, 인공수정체 도수 계산 등에 쓰입니다.',
  'tear-lipid': '눈물층의 기름층 두께를 측정하는 검사입니다.',
  'eye-ultrasound': '초음파로 안구 내부를 보는 검사입니다.',
  'serum-drops': '본인의 혈액에서 분리한 혈청으로 만든 안약입니다.',
};

export type PriceRow = { clinic: Clinic; items: NpItem[]; min: number; max: number; url: string | null };
export type Stat = { n: number; min: number; median: number; max: number };
export type PriceGroup = { key: string; label: string; desc: string; rows: PriceRow[]; stat: Stat | null };

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
/** 기관마다 해당 항목의 최저가 하나를 대표값으로 삼아 통계를 낸다 (제품이 많은 기관이 통계를 끌고 가지 않도록) */
export const statOf = (rows: PriceRow[]): Stat | null =>
  rows.length ? { n: rows.length, min: Math.min(...rows.map((r) => r.min)), median: median(rows.map((r) => r.min)), max: Math.max(...rows.map((r) => r.max)) } : null;

const byId = new Map(ALL.map((c) => [c.id, c]));
let cache: PriceGroup[] | null = null;
export function priceGroups(): PriceGroup[] {
  if (cache) return cache;
  cache = data.groups.map(({ key, label }) => {
    const rows: PriceRow[] = [];
    for (const [id, h] of Object.entries(data.hospitals)) {
      const clinic = byId.get(id); if (!clinic) continue;
      const items = h.items.filter((x) => x.g === key);
      if (!items.length) continue;
      const amts = items.map((x) => x.amt);
      rows.push({ clinic, items, min: Math.min(...amts), max: Math.max(...amts), url: h.url });
    }
    rows.sort((a, b) => a.clinic.sidoCode.localeCompare(b.clinic.sidoCode) || a.clinic.name.localeCompare(b.clinic.name, 'ko'));
    return { key, label, desc: DESC[key] ?? '', rows, stat: statOf(rows) };
  }).filter((g) => g.rows.length > 0);
  return cache;
}
export const priceGroup = (key: string) => priceGroups().find((g) => g.key === key);

/** 시군구 페이지가 있으면 그 경로, 없으면 시도 경로 */
export function areaHref(c: Clinic) {
  const s = sidos().find((x) => x.code === c.sidoCode);
  if (!s) return '/eye';
  const p = sgguPages().find((x) => x.sido.code === c.sidoCode && x.sggu.code === c.sgguCode);
  return p ? sgguPath(p.sido, p.sggu) : `/eye/${s.slug}`;
}

/** 특정 기관 목록(시군구 등)에 걸린 비급여 가격 */
export const pricesFor = (ids: Set<string>) =>
  priceGroups().map((g) => ({ ...g, rows: g.rows.filter((r) => ids.has(r.clinic.id)) })).filter((g) => g.rows.length > 0);

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
export const fmtFrom = (d: string) => (d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : d);
