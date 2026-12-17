import { fmtDate } from './data';
import { dept, josa, type Clinic, type DeptKey } from './dept';
import { hoursFetchedAt, hoursPartial, hoursRaw } from './hours';
import { priceGroup, pricesFor, won } from './nonpay';

export type QA = { q: string; a: string };

const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri'];
const end = (span: string) => Number(span.split('-')[1]);
const t = (s: string) => `${s.slice(0, 2)}:${s.slice(2)}`;
const span = (s: string) => { const [a, b] = s.split('-'); return `${t(a)}~${t(b)}`; };
const pct = (a: number, b: number) => Math.round((a / b) * 100);

/** 기관마다 적는 방식이 다른 점심시간("13시00분~14시00분", "1시~2시", "13:00~14:00")을 "13:00~14:00" 꼴로 맞춘다. 읽지 못하면 null */
export function lunchSpan(raw?: string): string | null {
  if (!raw) return null;
  const m = [...raw.matchAll(/(\d{1,2})\s*(?:시|:)\s*(\d{1,2})?/g)];
  if (m.length !== 2) return null;
  const [a, b] = m.map((x) => { let h = Number(x[1]); const mi = Number(x[2] ?? 0); if (h < 8) h += 12; return h * 100 + mi; });
  if (!(a >= 1100 && a <= 1500 && b > a && b <= 1600) || a % 100 >= 60 || b % 100 >= 60) return null;
  const f = (n: number) => `${String(Math.floor(n / 100)).padStart(2, '0')}:${String(n % 100).padStart(2, '0')}`;
  return `${f(a)}~${f(b)}`;
}

const PRICE_KEYS: Record<DeptKey, string[]> = { dental: ['implant', 'crown'], eye: ['premium-iol', 'lasik', 'lasek'], ortho: ['manual-therapy', 'eswt'], plastic: [], korean: ['chuna', 'yakchim'], internal: [], peds: [], ent: [], derm: [] };
const top = (m: Map<string, number>, n: number) => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')).slice(0, n);
const names = (list: Clinic[], n: number, extra: (c: Clinic) => string) =>
  [...list].sort((a, b) => a.name.localeCompare(b.name, 'ko')).slice(0, n).map((c) => `${c.name}(${extra(c)})`).join(', ');

/**
 * 한 지역(시군구, 역 주변)의 기관 목록에서 환자가 자주 묻는 질문과 답을 만든다.
 * 답은 모두 공공데이터를 센 값이고, 값이 없는 질문은 만들지 않는다. 추천이나 순위는 넣지 않는다.
 * @param place 질문에 쓰는 이름 ("서울 강남구", "강남역 근처")
 * @param scope 답에서 범위를 밝히는 말 ("서울 강남구", "강남역에서 직선거리 500m 안")
 */
export function areaFaq(k: DeptKey, place: string, scope: string, list: Clinic[]): QA[] {
  const D = dept(k); const c = D.cfg;
  const g = D.group(list);
  const all = [...g.main, ...g.hospital];
  if (!all.length) return [];
  const out: QA[] = [];

  // 1. 몇 곳
  const dong = new Map<string, number>();
  for (const x of g.main) if (x.dong) dong.set(x.dong, (dong.get(x.dong) ?? 0) + 1);
  const dongTop = top(dong, 3);
  out.push({
    q: `${place} ${c.name}${josa(c.name, '은', '는')} 몇 곳인가요?`,
    a: `${D.asOfKo()} 기준 ${scope}에 등록된 ${c.main}은 ${g.main.length}곳${g.hospital.length ? `, ${c.hospCaption}은 ${g.hospital.length}곳` : ''}입니다.`
      + (dong.size > 3 && dongTop[0][1] > 1 ? ` ${c.main}이 많은 동은 ${dongTop.map(([n, v]) => `${n}(${v}곳)`).join(', ')} 순입니다.` : ''),
  });

  // 2~6. 진료시간, 점심, 주차 (심평원에 등록한 기관만 셀 수 있다)
  const hs = all.map((x) => ({ x, h: hoursRaw(x.id) })).filter((v) => v.h);
  const reg = hs.filter((v) => Object.keys(v.h!.days ?? {}).length > 0);
  const partial = hoursPartial(k) ? ' 진료시간은 기관이 많아 나눠 받는 중이라 실제보다 적게 집계되었을 수 있습니다.' : '';
  // 진료시간을 등록한 곳이 너무 적으면(3곳 미만이거나 전체의 10% 미만) 대표성이 없어 묻지 않는다
  if (reg.length >= 3 && reg.length >= all.length * 0.1) {
    const base = `진료시간이 등록된 ${reg.length}곳 가운데`;
    const sun = reg.filter((v) => v.h!.days.sun);
    out.push({
      q: `${place}에서 일요일에 진료하는 ${c.name}${josa(c.name, '은', '는')} 어디인가요?`,
      a: (sun.length
        ? `${base} 일요일 진료를 등록한 곳은 ${sun.length}곳입니다. ${names(sun.map((v) => v.x), 5, (x) => [x.dong, span(hoursRaw(x.id)!.days.sun)].filter(Boolean).join(', '))}${sun.length > 5 ? ' 등입니다' : '입니다'}.`
        : `${base} 일요일 진료를 등록한 곳은 없습니다.`)
        + ` 공휴일과 겹치면 달라질 수 있으니 방문 전에 전화로 확인하세요 (${hoursFetchedAt(k)} 기준).${partial}`,
    });
    const wkEnd = (v: (typeof reg)[number]) => Math.max(0, ...WEEK.map((d) => v.h!.days[d]).filter(Boolean).map(end));
    const n19 = reg.filter((v) => wkEnd(v) >= 1900); const n20 = reg.filter((v) => wkEnd(v) >= 2000); const n21 = reg.filter((v) => wkEnd(v) >= 2100);
    const nd = new Map<string, number>();
    for (const v of n19) if (v.x.dong) nd.set(v.x.dong, (nd.get(v.x.dong) ?? 0) + 1);
    out.push({
      q: `${place}에서 평일 저녁 늦게까지 진료하는 ${c.name}${josa(c.name, '은', '는')} 몇 곳인가요?`,
      a: n19.length
        ? `${base} 평일 중 하루라도 19시 이후까지 진료하는 곳은 ${n19.length}곳이고, 20시 이후는 ${n20.length}곳, 21시 이후는 ${n21.length}곳입니다.`
          + (nd.size > 3 ? ` 동별로는 ${top(nd, 3).map(([n, v]) => `${n} ${v}곳`).join(', ')} 순입니다.` : '')
          + ' 늦게까지 하는 요일은 기관마다 다릅니다.'
        : `${base} 평일 19시 이후까지 진료한다고 등록한 곳은 없습니다.`,
    });
    const sat = reg.filter((v) => v.h!.days.sat);
    out.push({
      q: `${place}에서 토요일에 진료하는 ${c.name}${josa(c.name, '은', '는')} 몇 곳인가요?`,
      a: sat.length
        ? `${base} 토요일 진료를 등록한 곳은 ${sat.length}곳이고, 이 가운데 15시 이후까지 하는 곳은 ${sat.filter((v) => end(v.h!.days.sat) >= 1500).length}곳입니다.`
        : `${base} 토요일 진료를 등록한 곳은 없습니다.`,
    });
    const lunch = new Map<string, number>(); let lunchN = 0;
    for (const v of reg) { const s = lunchSpan(v.h!.lunch); if (s) { lunchN++; lunch.set(s, (lunch.get(s) ?? 0) + 1); } }
    if (lunchN >= 3) {
      const lt = top(lunch, 2);
      out.push({
        q: `${place} ${c.name}의 점심시간은 보통 언제인가요?`,
        a: `평일 점심시간을 읽을 수 있게 등록한 ${lunchN}곳 가운데 가장 많은 시간대는 ${lt[0][0]}(${lt[0][1]}곳)${lt[1] ? `이고, 다음은 ${lt[1][0]}(${lt[1][1]}곳)` : ''}입니다.`,
      });
    }
  }
  const park = hs.filter((v) => v.h!.park);
  if (park.length >= 3) {
    const ok = park.filter((v) => v.h!.park!.qty > 0);
    out.push({
      q: `${place}에서 주차할 수 있는 ${c.name}${josa(c.name, '은', '는')} 몇 곳인가요?`,
      a: `주차 정보를 등록한 ${park.length}곳 가운데 주차 가능 대수가 1대 이상인 곳은 ${ok.length}곳이고, 이 중 ${ok.filter((v) => !v.h!.park!.paid).length}곳은 무료로 등록했습니다. 건물 공용 주차장인 경우가 많으니 방문 전에 확인하세요.`,
    });
  }

  // 7. 비급여 금액 (병원급만 공개)
  const local = pricesFor(k, new Set(g.hospital.map((x) => x.id)));
  let priced = 0;
  for (const key of PRICE_KEYS[k]) {
    if (priced >= 2) break;
    const pg = local.find((x) => x.key === key); const nat = priceGroup(k, key)?.stat;
    if (!pg || !nat) continue;
    const min = Math.min(...pg.rows.map((r) => r.min)); const max = Math.max(...pg.rows.map((r) => r.max));
    out.push({
      q: `${place} ${pg.label} 가격은 얼마인가요?`,
      a: `${scope}의 병원급 ${pg.rows.length}곳이 건강보험심사평가원에 공개한 금액은 ${min === max ? won(min) : `${won(min)}에서 ${won(max)} 사이`}입니다. 금액을 공개한 전국 ${nat.n}곳의 중간값은 ${won(nat.median)}입니다. ${c.main}(의원급) 금액은 공개 자료에 없습니다.`,
    });
    priced++;
  }

  // 8. 이름에 내건 진료 분야 (치과)
  if (k === 'dental') {
    const ortho = all.filter((x) => x.name.includes('교정')).length;
    const pedi = all.filter((x) => /소아|어린이/.test(x.name)).length;
    if (ortho + pedi > 0) out.push({
      q: `${place}에서 교정이나 소아치과를 이름에 내건 치과는 몇 곳인가요?`,
      a: `기관 이름에 '교정'이 들어간 곳은 ${ortho ? `${ortho}곳` : '없고'}${ortho ? '이고' : ''}, '소아'나 '어린이'가 들어간 곳은 ${pedi ? `${pedi}곳입니다` : '없습니다'}. 이름에 표시하지 않고 해당 진료를 하는 곳도 있으니 기관에 확인하세요.`,
    });
  }

  // 9. 의사 수 (의원급만: 병원급은 병원 전체 의사 수라서 뺀다)
  const doc = g.main.filter((x) => x.doctors);
  if (doc.length >= 3) {
    const one = doc.filter((x) => x.doctors === 1).length; const many = doc.filter((x) => x.doctors! >= 5).length;
    out.push({
      q: `${place} ${c.main} 가운데 의사가 여러 명인 곳은 얼마나 되나요?`,
      a: `의사 수가 등록된 ${c.main} ${doc.length}곳 가운데 의사가 1명인 곳은 ${one}곳(${pct(one, doc.length)}%), 2명에서 4명인 곳은 ${doc.length - one - many}곳, 5명 이상인 곳은 ${many}곳입니다.`,
    });
  }

  // 10. 최근 개설
  const opened = g.main.filter((x) => x.opened && x.opened.length === 8).sort((a, b) => b.opened!.localeCompare(a.opened!));
  if (opened.length) {
    const from = Number(D.FETCHED_AT.slice(0, 4)) - 1;
    const recent = opened.filter((x) => Number(x.opened!.slice(0, 4)) >= from);
    const last = opened[0];
    out.push({
      q: `${place}에서 최근에 문을 연 ${c.main}은 어디인가요?`,
      a: `개설일 기준으로 ${from}년 1월 이후 문을 연 ${c.main}은 ${recent.length ? `${recent.length}곳입니다` : '없습니다'}. 가장 최근에 개설된 곳은 ${last.name}(${[last.dong, `${fmtDate(last.opened)} 개설`].filter(Boolean).join(', ')})입니다.`,
    });
  }
  return out;
}
