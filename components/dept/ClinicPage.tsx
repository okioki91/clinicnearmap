import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { SITE_URL, fmtDate, homeUrl } from '../../lib/data';
import { dept, type Clinic, type DeptKey } from '../../lib/dept';
import { asmFetchedAt, asmOf, changesOf, canonicalClinicPath, clinicBySlug, clinicPath, clinicSlugs, goneClinicPath, detailChecked, detailFetchedAt, detailOf, pharmMeta, pharmaciesOf } from '../../lib/clinic';
import { hiraHoursFetchedAt, hoursFetchedAt, hoursPartial, hoursRaw, NMC_HOURS } from '../../lib/hours';
import { npMeta, priceGroups, won } from '../../lib/nonpay';
import { fmtM, nearestStation } from '../../lib/station';
import { diseaseLink } from '../../lib/disease';
import { isThinClinic } from '../../lib/thin';
import { Crumbs, JsonLd, naverMap } from '../ui';
import KakaoMap from '../KakaoMap';

export const clinicParams = (k: DeptKey) => clinicSlugs(k).map((slug) => ({ slug }));

const DAYS: [string, string][] = [['mon', '월요일'], ['tue', '화요일'], ['wed', '수요일'], ['thu', '목요일'], ['fri', '금요일'], ['sat', '토요일'], ['sun', '일요일']];
const SCHEMA_DAY: Record<string, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
const t = (s: string) => `${s.slice(0, 2)}:${s.slice(2)}`;
const span = (v: string) => { const [a, b] = v.split('-'); return `${t(a)}~${t(b)}`; };
const HOSP = new Set(['상급종합', '종합병원', '병원', '치과병원', '한방병원']);
const SPECIALTY: Partial<Record<DeptKey, string>> = { eye: 'https://schema.org/Optometric', dental: 'https://schema.org/Dentistry', ortho: 'https://schema.org/Musculoskeletal', plastic: 'https://schema.org/PlasticSurgery', internal: 'https://schema.org/InternalMedicine', peds: 'https://schema.org/Pediatric', ent: 'https://schema.org/Otolaryngologic', derm: 'https://schema.org/Dermatology' };
/** 을/를, 은/는 등 받침에 맞는 조사 */
const josa = (w: string, a: string, b: string) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };

/** 페이지에 필요한 사실을 한곳에서 계산한다 (본문, 요약, FAQ, 구조화 데이터가 같은 값을 쓴다) */
function facts(k: DeptKey, c: Clinic) {
  const D = dept(k);
  const h = hoursRaw(c.id);
  const d = detailOf(k, c.id);
  const days = h?.days ?? {};
  const hasHours = Object.keys(days).length > 0;
  const wk = ['mon', 'tue', 'wed', 'thu', 'fri'].map((x) => days[x]).filter(Boolean);
  const wkSame = wk.length === 5 && new Set(wk).size === 1;
  const night = wk.some((s) => Number(s.split('-')[1]) >= 1900);
  const mainSdr = d?.sdr?.find((x) => x.n === D.cfg.name) ?? (k === 'dental' || k === 'korean' ? d?.sdr?.[0] : undefined);
  const openedYear = c.opened ? Number(c.opened.slice(0, 4)) : null;
  const sido = D.sidos().find((s) => s.code === c.sidoCode);
  const sggu = sido?.sggus.find((g) => g.code === c.sgguCode);
  const prices = priceGroups(k).map((g) => ({ g, row: g.rows.find((r) => r.clinic.id === c.id) })).filter((x) => x.row);
  const areaName = sggu ? sggu.fullName : c.sido;
  const road = c.addr.replace(/\s*\([^)]*\)\s*$/, '');
  // 요약: 있는 사실만 이어 붙인다
  const s1 = `${c.name}${josa(c.name, '은', '는')} ${areaName}${c.dong ? ` ${c.dong}` : ''}에 있는 ${HOSP.has(c.type) ? `${c.type === '병원' || c.type === '치과병원' || c.type === '한방병원' ? c.type : c.type + ' 의료기관'}` : D.cfg.main}${openedYear ? `으로, ${openedYear}년 ${Number(c.opened!.slice(4, 6))}월에 문을 열었습니다` : '입니다'}.`;
  const s2 = c.doctors ? ` 의사는 ${c.doctors}명${mainSdr ? `이고 이 가운데 ${mainSdr.n} 전문의가 ${mainSdr.c}명` : ''}입니다.` : '';
  const s3 = hasHours
    ? ` ${wkSame ? `평일 ${span(wk[0])}` : wk.length ? '평일은 요일별로 시간이 다르고' : ''}${wkSame ? ', ' : wk.length ? ' ' : ''}토요일은 ${days.sat ? span(days.sat) : '휴진'}, 일요일은 ${days.sun ? span(days.sun) : '휴진'}${josa(days.sun ? '1' : '진', '으로', '으로')} ${h?.nmc ? '국립중앙의료원 자료에 ' : ''}등록되어 있습니다.`
    : '';
  const s4 = h?.near ? ` 가까운 곳은 ${h.near.name}${h.near.dir ? ` ${h.near.dir}` : ''}${h.near.dist ? `(${h.near.dist})` : ''}입니다.` : '';
  // 아래 영역(심평원 등 공개 자료)에 실린 내용을 한 문장씩 이어 붙인다. 평가 등급은 값 대신 항목 수만 말한다.
  const more: string[] = [];
  if (d?.spcl?.length) more.push(`보건복지부가 지정한 ${d.spcl.join(', ')} 전문병원입니다.`);
  if (d?.dgs?.length) more.push(`심평원에 신고된 진료과목은 ${d.dgs.length > 5 ? `${d.dgs.slice(0, 3).join(', ')} 등 ${d.dgs.length}개` : d.dgs.join(', ')}입니다.`);
  if (d?.top?.list.length) more.push(`최근 1년 동안 많이 진료한 질병은 ${d.top.list.join(', ')}입니다(가나다순).`);
  if (!hasHours && hoursFetchedAt(k) && !hoursPartial(k)) more.push(NMC_HOURS.has ? '진료시간은 심평원과 국립중앙의료원 자료 어디에도 등록되어 있지 않습니다.' : '진료시간은 심평원에 등록되어 있지 않습니다.');
  if (d?.fac && (d.fac.beds > 0 || d.fac.op > 0)) more.push(`${[d.fac.beds > 0 ? `병상 ${d.fac.beds}개` : '', d.fac.op > 0 ? `수술실 ${d.fac.op}실` : ''].filter(Boolean).join('와 ')}${d.fac.op > 0 ? '을' : '를'} 갖추고 있습니다.`);
  if (d?.eq?.length) more.push(`심평원에 신고된 장비는 ${d.eq.slice(0, 3).map((x) => `${x.n} ${x.c}대`).join(', ')}${d.eq.length > 3 ? ` 등 ${d.eq.length}종` : ''}입니다.`);
  if (prices.length) more.push(`${prices.slice(0, 2).map((x) => x.g.label).join(', ')}${prices.length > 2 ? ` 등 ${prices.length}개 항목` : ''}의 비급여 금액을 공개하고 있습니다.`);
  const asm = asmOf(k, c.id);
  if (asm?.length) more.push(`심평원 평가 결과는 ${asm.length}개 항목이 공개되어 있습니다.`);
  if (h?.near) more.push(s4.trim());
  const st = nearestStation(k, c);
  if (st) more.push(`좌표로 계산한 가장 가까운 지하철역은 ${st.s.name}(직선거리 ${fmtM(st.m)})입니다.`);
  if (h?.park && h.park.qty > 0) more.push(`주차는 ${h.park.qty}대까지 할 수 있고 ${h.park.paid ? '유료' : '무료'}입니다.`);
  const ph = pharmaciesOf(k, c.id);
  if (ph?.total) more.push(`직선거리 ${pharmMeta(k).radius}m 안에는 약국이 ${ph.total}곳 있습니다.`);
  const short = s1 + s2 + s3;
  return { D, h, d, st, days, hasHours, wk, wkSame, night, mainSdr, openedYear, sido, sggu, prices, areaName, road, short, summary: [short, ...more].join(' ') };
}

function faqs(k: DeptKey, c: Clinic, f: ReturnType<typeof facts>) {
  const out: { q: string; a: string }[] = [];
  const ph = pharmaciesOf(k, c.id);
  const { days, h, d } = f;
  if (f.hasHours) {
    out.push({ q: `${c.name}${josa(c.name, '은', '는')} 토요일에 진료하나요?`, a: days.sat ? `네. 심평원 등록 기준으로 토요일 ${span(days.sat)}에 진료합니다.` : '심평원 등록 기준으로 토요일 진료시간이 없습니다. 방문 전 기관에 확인하세요.' });
    out.push({ q: `${c.name}${josa(c.name, '은', '는')} 일요일이나 공휴일에 진료하나요?`, a: days.sun ? `일요일 ${span(days.sun)}에 진료하는 것으로 등록되어 있습니다.${h?.holi ? ` 공휴일은 "${h.holi}"으로 등록되어 있습니다.` : ''}` : `일요일 진료시간은 등록되어 있지 않습니다.${h?.holi ? ` 공휴일은 "${h.holi}"으로 등록되어 있습니다.` : ''}` });
    if (f.night) out.push({ q: `${c.name}${josa(c.name, '은', '는')} 평일 저녁에도 진료하나요?`, a: `네. 평일 중 19시 이후까지 진료하는 날이 있습니다: ${DAYS.filter(([x]) => days[x] && Number(days[x].split('-')[1]) >= 1900 && x !== 'sat' && x !== 'sun').map(([x, n]) => `${n} ${span(days[x])}`).join(', ')}.` });
  }
  for (const { g, row } of f.prices.slice(0, 2)) out.push({ q: `${c.name}의 ${g.label} 비용은 얼마인가요?`, a: `이 기관이 심평원에 신고한 ${g.label} 금액은 ${row!.min === row!.max ? won(row!.min) : `${won(row!.min)}~${won(row!.max)}`}입니다. 실제 비용은 검사 결과와 시술 범위에 따라 달라질 수 있습니다.` });
  if (f.mainSdr) out.push({ q: `${c.name}의 ${f.mainSdr.n} 전문의는 몇 명인가요?`, a: `${c.doctors ? `의사 ${c.doctors}명 가운데 ` : ''}${f.mainSdr.n} 전문의가 ${f.mainSdr.c}명입니다.` });
  if (d?.dgs?.length) out.push({ q: `${c.name}의 진료과목은 무엇인가요?`, a: `심평원에 신고된 진료과목은 ${d.dgs.join(', ')}${d.dgs.length > 1 ? ` ${d.dgs.length}개` : ''}입니다. 진료과목은 기관이 신고한 것이며, 그 과목의 전문의가 있다는 뜻은 아닙니다.` });
  if (d?.top) out.push({ q: `${c.name}에서는 어떤 질병을 많이 진료하나요?`, a: `심평원 공개 자료 기준으로 최근 1년 동안 많이 진료한 질병 ${d.top.list.length}개는 ${d.top.list.join(', ')}입니다. 순위가 아니라 가나다순입니다.` });
  if (!h?.near && f.st) out.push({ q: `${c.name}에서 가장 가까운 지하철역은 어디인가요?`, a: `좌표로 계산하면 ${f.st.s.lines.join('·')} ${f.st.s.name}이 직선거리 ${fmtM(f.st.m)}로 가장 가깝습니다. 실제 걷는 거리는 출구와 길에 따라 더 깁니다.` });
  if (h?.near) out.push({ q: `${c.name}에서 가장 가까운 역이나 정류장은 어디인가요?`, a: `${h.near.name}${h.near.dir ? ` ${h.near.dir}` : ''}${h.near.dist ? `에서 ${h.near.dist}` : ''}${h.near.dist ? '입니다' : '입니다'}.` });
  if (h?.park) out.push({ q: `${c.name}에 주차할 수 있나요?`, a: h.park.qty > 0 ? `주차 가능 대수는 ${h.park.qty}대이고 ${h.park.paid ? '유료' : '무료'}로 등록되어 있습니다.${h.park.note ? ` ${h.park.note}` : ''}` : '주차 가능 대수가 0대로 등록되어 있습니다.' });
  if (d?.spcl?.length) out.push({ q: `${c.name}${josa(c.name, '은', '는')} 전문병원인가요?`, a: `네. 보건복지부 지정 전문병원 분야로 ${d.spcl.join(', ')}${josa(d.spcl.at(-1)!, '이', '가')} 등록되어 있습니다.` });
  if (ph?.list.length) out.push({ q: `${c.name} 근처에 약국이 있나요?`, a: `직선거리 ${pharmMeta(k).radius}m 안에 약국이 ${ph.total}곳 있습니다. 가장 가까운 곳은 ${ph.list[0].n}(${ph.list[0].d}m)입니다.` });
  out.push({ q: `${c.name}의 주소와 전화번호는 무엇인가요?`, a: `주소는 ${c.addr}${c.tel ? `, 전화번호는 ${c.tel}` : ''}입니다.` });
  return out;
}

export function clinicMetadata(k: DeptKey, slug: string): Metadata {
  const c = clinicBySlug(k, slug);
  if (!c) return {};
  const f = facts(k, c);
  // 같은 시군구에 이름이 같은 다른 기관이 있으면(주소 끝이 -2, -3) 제목에 동과 도로명을 더해 구분한다
  const twin = /-\d+$/.test(slug) || !!clinicBySlug(k, `${slug}-2`);
  const road = c.addr.replace(/\s*\([^)]*\)\s*$/, '').split(',')[0].split(' ').slice(-2).join(' ');
  const place = twin ? `${f.areaName}${c.dong ? ` ${c.dong}` : ''} ${road}` : f.areaName;
  return {
    title: `${c.name} (${place}) 진료시간·위치·전화`,
    description: f.short.length <= 160 ? f.short : f.short.slice(0, 157) + "…",
    alternates: { canonical: canonicalClinicPath(k, c) },
    ...(isThinClinic(k, c) ? { robots: { index: false, follow: true } } : {}),
  };
}

const Card = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div className="fact"><div className="fact-l">{label}</div><div className="fact-v">{value}</div>{sub && <div className="fact-s">{sub}</div>}</div>
);

/** 다빈도 질병 집계에서 빠지는 비급여 진료의 예 */
const NONPAY_EX: Partial<Record<DeptKey, string>> = { eye: '시력교정술', ortho: '도수치료', plastic: '미용 목적 수술' };

export default function ClinicPage({ k, slug }: { k: DeptKey; slug: string }) {
  const c = clinicBySlug(k, slug);
  if (!c) { const gone = goneClinicPath(k, slug); if (gone) permanentRedirect(gone); notFound(); }
  const f = facts(k, c);
  const { D, h, d, days, sido, sggu } = f;
  const cfg = D.cfg;
  const path = clinicPath(k, c)!;
  // 구조화 데이터의 @id/url 은 대표 주소로 맞춘다 (여러 진료과 페이지가 같은 기관을 가리킴)
  const url = `${SITE_URL}${canonicalClinicPath(k, c)}`;
  const sgguHref = sido && sggu?.hasPage ? D.sgguPath(sido, sggu) : sido ? D.sidoPath(sido) : `/${cfg.slug}`;
  const g = sggu ? D.group(sggu.items) : null;
  const sameDong = sggu && c.dong ? [...g!.main, ...g!.hospital].filter((x) => x.dong === c.dong && x.id !== c.id).sort((a, b) => a.name.localeCompare(b.name, 'ko')) : [];
  const qa = faqs(k, c, f);
  const changes = changesOf(k, c.id);
  const checked = detailChecked(k, c.id);
  const np = npMeta(k);
  const asm = asmOf(k, c.id);
  const ph = pharmaciesOf(k, c.id);
  const pm = pharmMeta(k);
  const phHours = (x: Record<string, string>) => { const wk = ['mon', 'tue', 'wed', 'thu', 'fri'].map((y) => x[y]); const same = wk.every((y) => y && y === wk[0]); return [same ? `평일 ${span(wk[0])}` : wk.some(Boolean) ? '평일 요일별 다름' : null, x.sat ? `토 ${span(x.sat)}` : null, x.sun ? `일 ${span(x.sun)}` : null].filter(Boolean).join(', ') || '미등록'; };
  const crumbs = [{ name: '홈', href: '/' }, { name: cfg.name, href: `/${cfg.slug}` }, ...(sido ? [{ name: sido.name, href: D.sidoPath(sido) }] : []), ...(sido && sggu?.hasPage ? [{ name: sggu.name, href: D.sgguPath(sido, sggu) }] : []), { name: c.name, href: path }];

  return (
    <>
      <Crumbs items={crumbs} />
      <div className="clinic-head">
        <h1>{c.name}</h1>
        <span className="tag">{c.type}</span>
        <span className="tag">{f.areaName}{c.dong ? ` ${c.dong}` : ''}</span>
        {d?.spcl?.map((x) => <span key={x} className="tag tag-on">보건복지부 지정 {x} 전문병원</span>)}
      </div>
      <p className="lead">{f.summary}</p>
      <p className="source">기준일 {D.asOfKo()} · 출처 건강보험심사평가원 공공데이터 · 이 페이지는 추천이나 평가가 아닌 등록 정보입니다.</p>
      <div className="actions">
        {c.tel && <a className="btn btn-main" href={`tel:${c.tel}`}>전화 {c.tel}</a>}
        <a className="btn" href={naverMap(c)} target="_blank" rel="nofollow noopener">네이버 지도에서 보기</a>
        {homeUrl(c.url) && <a className="btn" href={homeUrl(c.url)} target="_blank" rel="nofollow noopener">홈페이지</a>}
      </div>

      <div className="facts">
        {c.doctors ? <Card label={f.mainSdr ? `${f.mainSdr.n} 전문의` : '의사 수'} value={f.mainSdr ? `${f.mainSdr.c}명` : `${c.doctors}명`} sub={f.mainSdr ? `의사 총 ${c.doctors}명` : undefined} /> : null}
        {c.opened && <Card label="개설" value={`${f.openedYear}년`} sub={fmtDate(c.opened)} />}
        {d?.fac && (d.fac.beds > 0 || d.fac.op > 0) ? <Card label="병상 · 수술실" value={`${d.fac.beds}병상 · ${d.fac.op}실`} sub={d.fac.beds ? `상급 ${d.fac.hi}, 일반 ${d.fac.std}` : undefined} /> : null}
        {h?.near && <Card label="가까운 역·정류장" value={`${h.near.name}${h.near.dist ? ` ${h.near.dist}` : ''}`} sub={h.near.dir ?? undefined} />}
      </div>

      <div className="cols">
        <section>
          <h2>진료시간</h2>
          {f.hasHours ? (
            <>
              <div className="table-wrap">
                <table>
                  <caption>{c.name} 진료시간</caption>
                  <thead><tr><th scope="col">요일</th><th scope="col">진료시간</th></tr></thead>
                  <tbody>
                    {DAYS.map(([key, name]) => <tr key={key}><td>{name}</td><td>{days[key] ? span(days[key]) : key === 'sun' && h?.sun ? `휴진 (${h.sun})` : '휴진 또는 미등록'}</td></tr>)}
                    {h?.holi && <tr><td>공휴일</td><td>{h.holi}</td></tr>}
                    {h?.lunch && <tr><td>점심시간(평일)</td><td>{h.lunch}</td></tr>}
                    {h?.lunchSat && <tr><td>점심시간(토)</td><td>{h.lunchSat}</td></tr>}
                    {h?.rcvWeek && <tr><td>접수시간(평일)</td><td>{h.rcvWeek}</td></tr>}
                    {h?.rcvSat && <tr><td>접수시간(토)</td><td>{h.rcvSat}</td></tr>}
                  </tbody>
                </table>
              </div>
              <p className="tags">
                <span className={`tag ${days.sat ? 'tag-on' : ''}`}>{days.sat ? '토요일 진료' : '토요일 휴진'}</span>
                <span className={`tag ${days.sun ? 'tag-on' : ''}`}>{days.sun ? '일요일 진료' : '일요일 휴진'}</span>
                <span className={`tag ${f.night ? 'tag-on' : ''}`}>{f.night ? '평일 19시 이후 진료' : '평일 야간 없음'}</span>
                {h?.emy && <span className="tag tag-on">응급실 {[h.emy.day && '주간', h.emy.night && '야간'].filter(Boolean).join('·')} 운영</span>}
              </p>
              <p className="muted">{h?.manual ? `(업) 심평원에 등록되지 않아 운영자가 ${h.manual.source}에서 확인한 시간입니다 (${h.manual.checked}).` : h?.nmc ? `(중) 심평원에 등록된 시간이 없어 ${NMC_HOURS.source} 자료로 채운 시간입니다 (${NMC_HOURS.fetchedAt} 기준). 두 기관 자료는 서로 다를 수 있습니다.` : `심평원 등록 시간입니다 (${hoursFetchedAt(k)} 기준).`} 방문 전 기관에 확인하세요.</p>
            </>
          ) : (
            <p className="muted">{NMC_HOURS.has ? '심평원과 국립중앙의료원 자료 어디에도 이 기관의 진료시간이 없습니다.' : !hoursFetchedAt(k) || hoursPartial(k) ? '진료시간 자료를 나눠서 받는 중이라 아직 이 기관의 시간이 없거나, 심평원에 등록되지 않았습니다.' : '이 기관은 심평원에 진료시간을 등록하지 않았습니다.'}{' '}{c.tel ? <>전화 <a href={`tel:${c.tel}`}>{c.tel}</a>로 확인하세요.</> : '기관에 직접 확인하세요.'}</p>
          )}
        </section>
        <section>
          <h2>찾아가는 길</h2>
          {c.x && c.y ? <KakaoMap label={`${c.name} 위치 지도`} points={[{ id: c.id, name: c.name, lat: c.y, lng: c.x, tel: c.tel, addr: c.addr }, ...(ph?.list ?? []).filter((x) => x.x && x.y).map((x, i) => ({ id: `ph${i}`, name: x.n, lat: x.y!, lng: x.x!, tel: x.t, addr: `약국 · ${c.name}에서 ${x.d}m${x.a ? ` · ${x.a}` : ''}`, kind: 'pharmacy' as const }))]} /> : null}
          <div className="table-wrap">
            <table>
              <tbody>
                <tr><th scope="row">주소</th><td>{c.addr}{d?.fac?.zip ? ` (우 ${d.fac.zip})` : ''}</td></tr>
                {h?.near && <tr><th scope="row">대중교통</th><td>{h.near.name}{h.near.dir ? ` ${h.near.dir}` : ''}{h.near.dist ? ` ${h.near.dist}` : ''}</td></tr>}
                {f.st && <tr><th scope="row">가까운 지하철역</th><td>{f.st.href ? <Link href={f.st.href} prefetch={false}>{f.st.s.name}</Link> : f.st.s.name} ({f.st.s.lines.join(', ')}) 직선거리 {fmtM(f.st.m)}</td></tr>}
                {h?.park && <tr><th scope="row">주차</th><td>{h.park.qty}대, {h.park.paid ? '유료' : '무료'}{h.park.note ? ` (${h.park.note})` : ''}</td></tr>}
                {c.tel && <tr><th scope="row">전화</th><td><a href={`tel:${c.tel}`}>{c.tel}</a></td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {f.prices.length > 0 && (
        <section>
          <h2>이 기관이 공개한 비급여 금액</h2>
          <p>{c.name}{josa(c.name, '이', '가')} 건강보험심사평가원에 신고한 금액을, 같은 항목을 공개한 전국 기관의 중간값과 나란히 보여 줍니다. 금액이 낮거나 높다는 것이 진료의 질을 뜻하지는 않습니다.</p>
          <div className="table-wrap">
            <table>
              <caption>{c.name} 비급여 금액 ({np.fetchedAt} 기준)</caption>
              <thead><tr><th scope="col">항목</th><th scope="col">이 기관 금액</th><th scope="col">전국 중간값</th><th scope="col">공개 기관 수</th></tr></thead>
              <tbody>
                {f.prices.map(({ g: pg, row }) => (
                  <tr key={pg.key}>
                    <td><Link href={`/${cfg.slug}/price/${pg.key}`}>{pg.label}</Link></td>
                    <td>{row!.min === row!.max ? won(row!.min) : `${won(row!.min)} ~ ${won(row!.max)}`}{row!.items.length > 1 ? ` (${row!.items.length}개 제품·항목)` : ''}</td>
                    <td>{won(pg.stat!.median)}</td>
                    <td>{pg.stat!.n}곳</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted">중간값은 기관마다 가장 낮은 금액 하나를 골라 계산했습니다.{homeUrl(f.prices[0].row!.url) ? <> <a href={homeUrl(f.prices[0].row!.url)} target="_blank" rel="nofollow noopener">기관 누리집</a></> : null}</p>
        </section>
      )}

      {d?.top && (
        <section>
          <h2>이 의원에서 많이 진료한 질병</h2>
          <p>{c.name}{josa(c.name, '이', '가')} 최근 1년 동안 많이 진료한 질병 {d.top.list.length}개는 {d.top.list.join(', ')}입니다{d.top.ym.length === 6 ? ` (${d.top.ym.slice(0, 4)}년 ${Number(d.top.ym.slice(4))}월 기준)` : ''}.</p>
          <ul className="tags">{d.top.list.map((x) => { const href = diseaseLink(k, c, x); return <li key={x} className="tag">{href ? <Link href={href} prefetch={false}>{x}</Link> : x}</li>; })}</ul>
          <p className="muted">건강보험심사평가원이 건강보험 청구 자료로 집계해 공개한 것입니다. 순위가 아니라 가나다순이고, 비급여 진료{NONPAY_EX[k] ? `(예: ${NONPAY_EX[k]})` : ''}는 집계에 들어가지 않습니다. 출처: 심평원 병원진료정보조회서비스.</p>
        </section>
      )}

      <div className="cols">
        <section>
          <h2>진료과목과 의료진</h2>
          {d?.dgs?.length ? (
            <>
              <p>심평원에 신고된 진료과목은 {d.dgs.length}개입니다.</p>
              <ul className="tags">{d.dgs.map((x) => <li key={x} className="tag">{x}</li>)}</ul>
              <p className="muted">진료과목은 기관이 신고한 것으로, 그 과목의 전문의가 있다는 뜻은 아닙니다. 전문의 수는 아래에 따로 적었습니다.</p>
            </>
          ) : null}
          {d?.sdr?.length ? (
            <div className="table-wrap">
              <table>
                <caption>{c.name} 전문과목별 전문의 수</caption>
                <thead><tr><th scope="col">전문과목</th><th scope="col">전문의 수</th></tr></thead>
                <tbody>{d.sdr.map((x) => <tr key={x.n}><td>{x.n}</td><td>{x.c}명</td></tr>)}</tbody>
              </table>
            </div>
          ) : <p className="muted">{c.doctors ? `의사 수는 ${c.doctors}명입니다. ` : ''}{checked ? '전문과목별 전문의 수는 등록되어 있지 않습니다.' : '전문과목별 전문의 수는 받는 중입니다.'}</p>}
          <p className="muted">의료진 이름과 경력은 공공데이터에 없어 싣지 않습니다.</p>
        </section>
        <section>
          <h2>시설과 장비</h2>
          {d?.fac || d?.eq?.length ? (
            <div className="table-wrap">
              <table>
                <tbody>
                  {d.fac && d.fac.beds > 0 && <tr><th scope="row">병상</th><td>{d.fac.beds}병상 (상급 {d.fac.hi}, 일반 {d.fac.std})</td></tr>}
                  {d.fac && d.fac.op > 0 && <tr><th scope="row">수술실</th><td>{d.fac.op}실</td></tr>}
                  {d.fac && d.fac.er > 0 && <tr><th scope="row">응급실 병상</th><td>{d.fac.er}병상</td></tr>}
                  {d.fac?.org && <tr><th scope="row">설립 구분</th><td>{d.fac.org}</td></tr>}
                  {d.eq?.map((x) => <tr key={x.n}><th scope="row">{x.n}</th><td>{x.c}대</td></tr>)}
                </tbody>
              </table>
            </div>
          ) : <p className="muted">{checked ? '심평원에 등록된 시설·장비 정보가 없습니다.' : '시설·장비 정보는 받는 중입니다.'}</p>}
          {d?.eq?.length ? <p className="muted">장비는 심평원 신고 대상 장비만 나옵니다. 신고 대상이 아닌 장비는 보유하고 있어도 표시되지 않습니다.</p> : null}
        </section>
      </div>

      {asm && asm.length > 0 && (
        <section>
          <h2>심평원 평가 결과</h2>
          {asm.length > 0 ? (
            <>
              <p>건강보험심사평가원이 공개한 {c.name}의 평가항목별 등급입니다. 등급은 1등급부터 5등급까지 있고, 심평원 기준으로 1등급이 가장 높은 등급입니다.</p>
              <div className="table-wrap">
                <table>
                  <caption>{c.name} 심평원 평가 등급 ({asmFetchedAt(k)} 조회)</caption>
                  <thead><tr><th scope="col">평가항목</th><th scope="col">등급</th></tr></thead>
                  <tbody>{asm.map((x) => <tr key={x.code}><td>{x.name}</td><td>{typeof x.grade === 'number' ? `${x.grade}등급` : x.grade}</td></tr>)}</tbody>
                </table>
              </div>
              <p className="muted">심평원이 공개한 등급을 그대로 옮긴 것이며, 이 사이트가 매긴 점수나 순위가 아닙니다. 평가항목은 약 처방 등 특정 영역에 대한 것이라 {cfg.name} 진료 전체의 수준을 뜻하지 않습니다. "등급제외"는 심평원이 그 항목의 등급을 매기지 않은 경우입니다. 평가 연도와 세부 지표는 <a href="https://www.hira.or.kr/ra/eval/getDiagEvlList.do?pgmid=HIRAA030004000100" target="_blank" rel="nofollow noopener">심평원 병원평가 페이지</a>에서 볼 수 있습니다.</p>
            </>
          ) : null}
        </section>
      )}

      {ph && (
        <section>
          <h2>근처 약국</h2>
          {ph.list.length > 0 ? (
            <>
              <p>{c.name}에서 직선거리 {pm.radius}m 안에 약국이 {ph.total}곳 있습니다.{ph.total > ph.list.length ? ` 가까운 순으로 ${ph.list.length}곳을 보여 줍니다.` : ' 가까운 순입니다.'}</p>
              <div className="table-wrap">
                <table>
                  <caption>{c.name} 근처 약국 ({pm.fetchedAt} 기준)</caption>
                  <thead><tr><th scope="col">약국</th><th scope="col">거리</th><th scope="col">주소</th><th scope="col">전화</th><th scope="col">운영시간</th></tr></thead>
                  <tbody>
                    {ph.list.map((x, i) => <tr key={x.n + x.d}><td>{x.x && x.y ? <button type="button" className="addr-btn" data-map-id={`ph${i}`} title="지도에서 보기">{x.n}</button> : x.n}</td><td>{x.d}m</td><td>{x.a}</td><td>{x.t ? <a href={`tel:${x.t}`}>{x.t}</a> : ''}</td><td>{phHours(x.h)}</td></tr>)}
                  </tbody>
                </table>
              </div>
              <p className="muted">거리는 좌표로 계산한 직선거리이고 추천 순서가 아닙니다. 운영시간은 약국이 등록한 시간이라 실제와 다를 수 있습니다. 출처: 국립중앙의료원 전국 약국 정보.</p>
            </>
          ) : <p className="muted">직선거리 {pm.radius}m 안에 등록된 약국이 없습니다.</p>}
        </section>
      )}

      {sggu && g && (
        <section>
          <h2>{sggu.name} {cfg.name} 안에서 보면</h2>
          <p>{sggu.fullName}에는 {cfg.main} {g.main.length}곳과 {cfg.hosp} {g.hospital.length}곳이 있습니다.{c.dong && sameDong.length ? ` ${c.dong}에는 이 기관 말고 ${sameDong.length}곳이 더 있습니다.` : ''}</p>
          {sameDong.length > 0 && (
            <ul className="grid">
              {sameDong.slice(0, 12).map((x) => <li key={x.id}>{clinicPath(k, x) ? <Link href={clinicPath(k, x)!}>{x.name}</Link> : x.name}</li>)}
            </ul>
          )}
          <p><Link href={sgguHref}>{sggu.hasPage ? `${sggu.name} ${cfg.name} 전체 목록 →` : `${sido!.name} ${cfg.name} 목록 →`}</Link></p>
          <p className="muted">순위나 추천 목록은 만들지 않습니다. 같은 지역 기관은 가나다순으로만 보여 줍니다.</p>
        </section>
      )}

      <section>
        <h2>자주 묻는 질문</h2>
        <dl className="faq">
          {qa.map((x) => <div key={x.q}><dt>{x.q}</dt><dd>{x.a}</dd></div>)}
        </dl>
      </section>

      <section>
        <h2>출처와 변경 기록</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">정보</th><th scope="col">출처</th><th scope="col">받은 날</th><th scope="col">갱신 주기</th></tr></thead>
            <tbody>
              <tr><td>이름, 주소, 전화, 개설일, 의사 수</td><td>심평원 병원정보서비스</td><td>{D.FETCHED_AT}</td><td>매월 1일</td></tr>
              <tr><td>진료시간, 교통, 주차</td><td>심평원 의료기관별상세정보서비스</td><td>{hiraHoursFetchedAt(k) || '받는 중'}</td><td>나눠서 순환</td></tr>
              {h?.nmc && <tr><td>진료시간 (심평원에 없을 때)</td><td>{NMC_HOURS.source}</td><td>{NMC_HOURS.fetchedAt}</td><td>매월 1일</td></tr>}
              <tr><td>{d?.dgs ? '진료과목, ' : ''}전문의, 시설, 장비, 전문병원 지정{d?.top ? ', 다빈도 질병' : ''}</td><td>심평원 의료기관별상세정보서비스{d?.top ? ', 병원진료정보조회서비스' : ''}</td><td>{checked ? detailFetchedAt(k) : '받는 중'}</td><td>나눠서 순환</td></tr>
              {asm && asm.length > 0 && <tr><td>평가 등급</td><td>심평원 병원평가정보서비스</td><td>{asmFetchedAt(k)}</td><td>매월 1일</td></tr>}
              {ph && <tr><td>근처 약국</td><td>국립중앙의료원 전국 약국 정보 조회 서비스</td><td>{pm.fetchedAt}</td><td>매월 1일</td></tr>}
              {f.prices.length > 0 && <tr><td>비급여 금액</td><td>심평원 비급여진료비정보조회서비스</td><td>{np.fetchedAt}</td><td>매월</td></tr>}
            </tbody>
          </table>
        </div>
        {changes.length > 0 ? (
          <ul>{changes.map((x, i) => <li key={i}>{x.date}: {x.text}</li>)}</ul>
        ) : <p className="muted">이 기관의 변경·정정 기록은 아직 없습니다. 갱신 때 이름, 주소, 전화, 의사 수, 진료시간이 바뀌면 날짜와 함께 여기에 남습니다.</p>}
        <p className="muted">정보가 다르면 <Link href="/correction">정정 요청</Link>으로 알려 주세요.</p>
      </section>

      <JsonLd data={{
        '@context': 'https://schema.org', '@type': HOSP.has(c.type) ? 'Hospital' : k === 'dental' ? 'Dentist' : 'MedicalClinic',
        '@id': url, name: c.name, url, sameAs: homeUrl(c.url), telephone: c.tel ?? undefined,
        medicalSpecialty: SPECIALTY[k],
        foundingDate: c.opened ? fmtDate(c.opened) : undefined,
        address: { '@type': 'PostalAddress', streetAddress: c.addr, addressLocality: c.sggu, addressRegion: c.sido, postalCode: d?.fac?.zip ?? undefined, addressCountry: 'KR' },
        geo: c.x && c.y ? { '@type': 'GeoCoordinates', latitude: c.y, longitude: c.x } : undefined,
        openingHoursSpecification: f.hasHours ? Object.entries(days).map(([key, v]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${SCHEMA_DAY[key]}`, opens: t(v.split('-')[0]), closes: t(v.split('-')[1]) })) : undefined,
      }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.slice(1).map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: `${SITE_URL}${x.href}` })) }} />
    </>
  );
}
