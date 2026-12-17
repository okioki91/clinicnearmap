import raw from '../data/hours.json';
import dentalRaw from '../data/hours-dental.json';
import manualRaw from '../data/hours-manual.json';
import type { DeptKey } from './dept';

export type H = {
  days: Record<string, string>; lunch?: string; lunchSat?: string; sun?: string; holi?: string; rcvWeek?: string; rcvSat?: string;
  near?: { name: string; dir: string | null; dist: string | null };
  park?: { qty: number; paid: boolean; note: string | null };
  emy?: { day: boolean; night: boolean };
};
type HData = { source: string; fetchedAt: string; targets: number; registered: number; checked?: number; items: Record<string, H>; changes?: { id: string; date: string; field: string; from: string; to: string }[] };
/* eslint-disable @typescript-eslint/no-require-imports */
const orthoRaw: unknown = require('../data/hours-ortho.json');
const plasticRaw: unknown = require('../data/hours-plastic.json');
const koreanRaw: unknown = require('../data/hours-korean.json');
const internalRaw: unknown = require('../data/hours-internal.json');
const pedsRaw: unknown = require('../data/hours-peds.json');
const entRaw: unknown = require('../data/hours-ent.json');
const dermRaw: unknown = require('../data/hours-derm.json');
const nmcRaw: unknown = require('../data/hours-nmc.json');
/* eslint-enable @typescript-eslint/no-require-imports */
const BY: Record<DeptKey, HData> = { eye: raw as HData, dental: dentalRaw as unknown as HData, ortho: orthoRaw as HData, plastic: plasticRaw as HData, korean: koreanRaw as HData, internal: internalRaw as HData, peds: pedsRaw as HData, ent: entRaw as HData, derm: dermRaw as HData };
const ALL_H = Object.values(BY);
/** 진료과별 파일을 하나로 합쳐 기관 id로 찾는다 (같은 병원이 여러 진료과에 있으면 어느 쪽 값이든 같다) */
const data = { source: BY.eye.source, fetchedAt: BY.eye.fetchedAt, registered: ALL_H.reduce((a, d) => a + d.registered, 0), items: Object.assign({}, ...[...ALL_H].reverse().map((d) => d.items)) as Record<string, H> };
/** 아직 한 바퀴를 다 돌지 못했으면 true (기관이 많아 나눠 받는 경우). 한 번도 받지 않았을 때도 true */
const hiraPartial = (k: DeptKey) => { const m = BY[k]; return !m.fetchedAt || !m.targets || (m.checked !== undefined && m.checked < m.targets); };

/* 국립중앙의료원 전국 병·의원 찾기 서비스: 심평원 진료시간이 없는 기관만 채운다 (scripts/fetch-nmc-hours.mjs) */
type NData = { source: string; fetchedAt: string; registered: number; pats: string[]; items: Record<string, number> };
const nmc = nmcRaw as NData;
export const NMC_HOURS = { source: nmc.source, fetchedAt: nmc.fetchedAt, has: nmc.registered > 0 };
const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const span2 = (v: string) => { const [a, b] = v.split('-'); return `${a.slice(0, 2)}:${a.slice(2)}~${b.slice(0, 2)}:${b.slice(2)}`; };
const nmcCache = new Map<number, H>();
function nmcOf(id: string): H | undefined {
  const i = nmc.items[id];
  if (i === undefined) return undefined;
  let h = nmcCache.get(i);
  if (!h) {
    const f = nmc.pats[i].split('|');
    const days: Record<string, string> = {};
    DAY_KEYS.forEach((d, j) => { if (f[j]) days[d] = f[j]; });
    h = { days, holi: f[7] ? span2(f[7]) : undefined };
    nmcCache.set(i, h);
  }
  return h;
}

/** 심평원 진료시간을 아직 다 받지 못했고, 국립중앙의료원 자료로도 채우지 못했으면 true */
export const hoursPartial = (k: DeptKey) => hiraPartial(k) && !NMC_HOURS.has;
export const hoursFetchedAt = (k: DeptKey) => BY[k].fetchedAt || (NMC_HOURS.has ? nmc.fetchedAt : BY.eye.fetchedAt);
/** 이 진료과의 심평원 진료시간을 받은 날 (없으면 빈 문자열) */
export const hiraHoursFetchedAt = (k: DeptKey) => BY[k].fetchedAt;

type Manual = H & { name: string; source: string; checked: string };
const manual = (manualRaw as unknown as { items: Record<string, Manual> }).items;
export const MANUAL_HOURS = manual;

export const HOURS_SOURCE = data.source;
export const HOURS_FETCHED_AT = data.fetchedAt;
export const hasHoursData = () => data.registered > 0 || Object.keys(manual).length > 0 || NMC_HOURS.has;

/** 평일 야간 기준: 평일 중 하루라도 19시 이후까지 진료 */
export const NIGHT_FROM = 1900;
const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri'];
const t = (s: string) => `${s.slice(0, 2)}:${s.slice(2)}`;
const fmt = (span: string) => { const [a, b] = span.split('-'); return `${t(a)}~${t(b)}`; };

export type HoursInfo = { sat: boolean; sun: boolean; night: boolean; text: string; lunch?: string; manual?: { source: string; checked: string }; nmc?: boolean };

export function hoursOf(id: string): HoursInfo | null {
  const m = data.items[id] ? undefined : manual[id];
  const n = data.items[id] || m ? undefined : nmcOf(id);
  const h: H | undefined = data.items[id] ?? m ?? n;
  if (!h || !Object.keys(h.days ?? {}).length) return null;
  const d = h.days;
  const wk = WEEK.map((k) => d[k]).filter(Boolean) as string[];
  const night = wk.some((s) => Number(s.split('-')[1]) >= NIGHT_FROM);
  const parts: string[] = [];
  if (wk.length) {
    const same = new Set(wk).size === 1;
    if (same) parts.push(`평일 ${fmt(wk[0])}`);
    else {
      const start = wk.map((s) => s.split('-')[0]).sort()[0];
      const end = wk.map((s) => s.split('-')[1]).sort().at(-1)!;
      parts.push(`평일 ${t(start)}~${t(end)}*`);
    }
  }
  parts.push(d.sat ? `토 ${fmt(d.sat)}` : '토 휴진');
  if (d.sun) parts.push(`일 ${fmt(d.sun)}`);
  return { sat: !!d.sat, sun: !!d.sun, night, text: parts.join(' · '), lunch: h.lunch, manual: m ? { source: m.source, checked: m.checked } : undefined, nmc: !!n };
}

/** 상세 페이지용: 심평원 등록값(없으면 운영자가 확인한 값, 그것도 없으면 국립중앙의료원 값) 그대로 */
export const hoursRaw = (id: string): (H & { manual?: { source: string; checked: string }; nmc?: boolean }) | null => {
  const m = data.items[id] ? undefined : manual[id];
  const n = data.items[id] || m ? undefined : nmcOf(id);
  const h = data.items[id] ?? m ?? n;
  return h ? { ...h, manual: m ? { source: m.source, checked: m.checked } : undefined, nmc: !!n } : null;
};
export const hoursChanges = (id: string) => ALL_H.flatMap((d) => d.changes ?? []).filter((c) => c.id === id);
