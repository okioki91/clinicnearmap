import raw from '../data/hours.json';
import manualRaw from '../data/hours-manual.json';

type H = { days: Record<string, string>; lunch?: string; sun?: string; holi?: string; rcvWeek?: string; rcvSat?: string };
const data = raw as { source: string; fetchedAt: string; targets: number; registered: number; items: Record<string, H> };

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
  if (!h) return null;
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
