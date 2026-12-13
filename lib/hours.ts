import raw from '../data/hours.json';
import dentalRaw from '../data/hours-dental.json';
import manualRaw from '../data/hours-manual.json';

export type H = {
  days: Record<string, string>; lunch?: string; lunchSat?: string; sun?: string; holi?: string; rcvWeek?: string; rcvSat?: string;
  near?: { name: string; dir: string | null; dist: string | null };
  park?: { qty: number; paid: boolean; note: string | null };
  emy?: { day: boolean; night: boolean };
};
type HData = { source: string; fetchedAt: string; targets: number; registered: number; items: Record<string, H> };
const eyeData = raw as HData;
const dentalData = dentalRaw as unknown as HData;
/** 진료과별 파일을 하나로 합쳐 기관 id로 찾는다 */
const data: HData = { ...eyeData, registered: eyeData.registered + dentalData.registered, items: { ...dentalData.items, ...eyeData.items } };
const meta = (k: 'eye' | 'dental') => (k === 'eye' ? eyeData : dentalData) as HData & { checked?: number };
/** 아직 한 바퀴를 다 돌지 못했으면 true (치과처럼 기관이 많아 나눠 받는 경우) */
export const hoursPartial = (k: 'eye' | 'dental') => { const m = meta(k); return m.checked !== undefined && m.checked < m.targets; };
export const hoursFetchedAt = (k: 'eye' | 'dental') => (k === 'eye' ? eyeData : dentalData).fetchedAt;

type Manual = H & { name: string; source: string; checked: string };
const manual = (manualRaw as unknown as { items: Record<string, Manual> }).items;
export const MANUAL_HOURS = manual;

export const HOURS_SOURCE = data.source;
export const HOURS_FETCHED_AT = data.fetchedAt;
export const hasHoursData = () => data.registered > 0 || Object.keys(manual).length > 0;

/** 평일 야간 기준: 평일 중 하루라도 19시 이후까지 진료 */
export const NIGHT_FROM = 1900;
const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri'];
const t = (s: string) => `${s.slice(0, 2)}:${s.slice(2)}`;
const fmt = (span: string) => { const [a, b] = span.split('-'); return `${t(a)}~${t(b)}`; };

export type HoursInfo = { sat: boolean; sun: boolean; night: boolean; text: string; lunch?: string; manual?: { source: string; checked: string } };

export function hoursOf(id: string): HoursInfo | null {
  const m = data.items[id] ? undefined : manual[id];
  const h: H | undefined = data.items[id] ?? m;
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
  return { sat: !!d.sat, sun: !!d.sun, night, text: parts.join(' · '), lunch: h.lunch, manual: m ? { source: m.source, checked: m.checked } : undefined };
}

/** 상세 페이지용: 심평원 등록값(없으면 운영자가 확인한 값) 그대로 */
export const hoursRaw = (id: string): (H & { manual?: { source: string; checked: string } }) | null => {
  const m = data.items[id] ? undefined : manual[id];
  const h = data.items[id] ?? m;
  return h ? { ...h, manual: m ? { source: m.source, checked: m.checked } : undefined } : null;
};
export const hoursChanges = (id: string) =>
  [...((raw as { changes?: { id: string; date: string; field: string; from: string; to: string }[] }).changes ?? []),
    ...((dentalRaw as { changes?: { id: string; date: string; field: string; from: string; to: string }[] }).changes ?? [])].filter((c) => c.id === id);
