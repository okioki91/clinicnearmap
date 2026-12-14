import raw from '../data/stations.json';
import { dept, type Clinic, type DeptKey } from './dept';

export type Station = { base: string; name: string; slug: string; lines: string[]; lat: number; lng: number; sido: string; aka?: string };
const DATA = raw as { source: string; asOf: string; items: Station[] };
export const STATIONS = DATA.items;
export const STATION_SOURCE = DATA.source;
export const STATION_AS_OF = DATA.asOf;
/** 역 페이지에 싣는 범위(직선거리, 미터)와 넓혀 보는 범위 */
export const NEAR_M = 500;
export const WIDE_M = 1000;

export type Near = { c: Clinic; m: number };

const RAD = Math.PI / 180;
export const meters = (lat1: number, lng1: number, lat2: number, lng2: number) =>
  Math.round(Math.hypot((lng2 - lng1) * RAD * Math.cos(((lat1 + lat2) / 2) * RAD), (lat2 - lat1) * RAD) * 6371000);

// 약 1.1km 칸으로 나눠 가까운 칸만 본다 (역 937개 × 기관 2만 곳을 다 재지 않도록)
const CELL = 0.01;
const cell = (lat: number, lng: number) => `${Math.floor(lat / CELL)}:${Math.floor(lng / (CELL * 1.25))}`;
const around = (lat: number, lng: number) => {
  const a = Math.floor(lat / CELL); const b = Math.floor(lng / (CELL * 1.25)); const out: string[] = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(`${a + i}:${b + j}`);
  return out;
};

type Idx = { near: Map<string, Near[]>; pages: Station[]; grid: Map<string, Station[]> };
const cache = new Map<DeptKey, Idx>();
function index(k: DeptKey): Idx {
  if (cache.has(k)) return cache.get(k)!;
  const D = dept(k);
  const g = D.group(D.ALL);
  const grid = new Map<string, Clinic[]>();
  for (const c of [...g.main, ...g.hospital]) {
    if (!c.x || !c.y) continue;
    const key = cell(c.y, c.x); const a = grid.get(key) ?? []; a.push(c); grid.set(key, a);
  }
  const near = new Map<string, Near[]>();
  for (const s of STATIONS) {
    const list: Near[] = [];
    for (const key of around(s.lat, s.lng)) for (const c of grid.get(key) ?? []) {
      const m = meters(s.lat, s.lng, c.y!, c.x!);
      if (m <= WIDE_M) list.push({ c, m });
    }
    near.set(s.slug, list.sort((a, b) => a.m - b.m || a.c.name.localeCompare(b.c.name, 'ko')));
  }
  const pages = STATIONS.filter((s) => (near.get(s.slug)![0]?.m ?? Infinity) <= NEAR_M);
  const sgrid = new Map<string, Station[]>();
  for (const s of STATIONS) { const key = cell(s.lat, s.lng); const a = sgrid.get(key) ?? []; a.push(s); sgrid.set(key, a); }
  const out = { near, pages, grid: sgrid };
  cache.set(k, out);
  return out;
}

/** 500m 안에 해당 진료과 기관이 한 곳이라도 있어 페이지를 만드는 역 */
export const stationPages = (k: DeptKey) => index(k).pages;
export const stationBySlug = (k: DeptKey, slug: string) => index(k).pages.find((s) => s.slug === slug);
export const stationPath = (k: DeptKey, s: Station) => `/${dept(k).cfg.slug}/station/${s.slug}`;
/** 역에서 1km 안의 기관, 가까운 순 */
export const nearOf = (k: DeptKey, s: Station) => index(k).near.get(s.slug) ?? [];
export const countNear = (k: DeptKey, s: Station) => nearOf(k, s).filter((x) => x.m <= NEAR_M).length;

/** 한 지점에서 가까운 역들 (직선거리 max 미터 이내, 가까운 순) */
export function stationsAround(k: DeptKey, lat: number, lng: number, max: number) {
  const { grid } = index(k);
  const a = Math.floor(lat / CELL); const b = Math.floor(lng / (CELL * 1.25)); const r = Math.ceil(max / 1000) + 1;
  const out: { s: Station; m: number }[] = [];
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const s of grid.get(`${a + i}:${b + j}`) ?? []) {
    const m = meters(lat, lng, s.lat, s.lng);
    if (m <= max) out.push({ s, m });
  }
  return out.sort((x, y) => x.m - y.m);
}

/** 기관에서 가장 가까운 역 (1km 이내). 그 역의 페이지가 있으면 경로도 준다. */
export function nearestStation(k: DeptKey, c: Clinic) {
  if (!c.x || !c.y) return null;
  const hit = stationsAround(k, c.y, c.x, WIDE_M)[0];
  if (!hit) return null;
  return { ...hit, href: m500(k, hit.s) ? stationPath(k, hit.s) : undefined };
}
const m500 = (k: DeptKey, s: Station) => index(k).pages.includes(s);
export const hasStationPage = m500;

/** 기관 목록(시군구 등)에 걸친 역: 목록 안의 기관이 500m 안에 한 곳이라도 있는 역 */
export function stationsOf(k: DeptKey, ids: Set<string>) {
  return index(k).pages.filter((s) => nearOf(k, s).some((x) => x.m <= NEAR_M && ids.has(x.c.id))).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
}

export const fmtM = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`);
