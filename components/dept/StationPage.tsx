import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SITE_URL, homeUrl } from '../../lib/data';
import { dept, hasDept, josa, type DeptKey, orgsOf } from '../../lib/dept';
import { areaFaq, type QA } from '../../lib/faq';
import { hoursFetchedAt, hoursOf, hoursPartial } from '../../lib/hours';
import { NEAR_M, STATIONS, STATION_AS_OF, STATION_SOURCE, WIDE_M, countNear, fmtM, nearOf, stationBySlug, stationPages, stationPath, stationsAround, type Station } from '../../lib/station';
import Faq from '../Faq';
import HoursFilter from '../HoursFilter';
import KakaoMap from '../KakaoMap';
import { ClinicTable, Crumbs, JsonLd } from '../ui';
import { Source } from './Hub';

const asOfKo = () => { const [y, m, d] = STATION_AS_OF.split('-').map(Number); return `${y}년 ${m}월 ${d}일`; };
function StationSource() {
  return <p className="source">역 위치 출처: {STATION_SOURCE}, {asOfKo()} 기준. 거리는 역 좌표와 기관 주소 좌표 사이의 직선거리를 계산한 어림값이며, 실제 걷는 거리는 출구와 길에 따라 더 깁니다.</p>;
}
const label = (s: Station) => `${s.name}${s.aka ? `(${s.aka})` : ''}`;

/** 한 역의 페이지에 필요한 값을 한곳에서 계산한다 */
function facts(k: DeptKey, s: Station) {
  const D = dept(k);
  const near = nearOf(k, s);
  const inside = near.filter((x) => x.m <= NEAR_M);
  const outer = near.filter((x) => x.m > NEAR_M);
  const g = D.group(inside.map((x) => x.c));
  const sggu = new Map<string, number>();
  for (const x of inside) sggu.set(x.c.sggu, (sggu.get(x.c.sggu) ?? 0) + 1);
  const sgguList = [...sggu.entries()].sort((a, b) => b[1] - a[1]);
  return { D, near, inside, outer, g, sgguList };
}

export const stationParams = (k: DeptKey) => (hasDept(k) ? stationPages(k).map((s) => ({ slug: s.slug })) : []);

export function stationMetadata(k: DeptKey, slug: string): Metadata {
  const s = stationBySlug(k, slug);
  if (!s) return {};
  const { D, inside, g } = facts(k, s); const c = D.cfg;
  return {
    title: `${s.name} 근처 ${c.name} ${inside.length}곳 (직선거리 ${NEAR_M}m)`,
    description: `${D.asOfKo()} 기준 ${s.lines.join('·')} ${label(s)}에서 직선거리 ${NEAR_M}m 안의 ${c.main} ${g.main.length}곳과 ${c.hosp} ${g.hospital.length}곳. 역에서 거리, 주소, 전화, 진료시간. 건강보험심사평가원 공공데이터.`,
    alternates: { canonical: stationPath(k, s) },
  };
}

export default function StationPage({ k, slug }: { k: DeptKey; slug: string }) {
  const s = stationBySlug(k, slug);
  if (!s) notFound();
  const { D, near, inside, outer, g, sgguList } = facts(k, s); const c = D.cfg;
  const path = stationPath(k, s); const url = `${SITE_URL}${path}`;
  const list = inside.map((x) => x.c);
  const dist = Object.fromEntries(near.map((x) => [x.c.id, fmtM(x.m)]));
  const hcount = { sat: 0, sun: 0, night: 0, reg: 0 };
  for (const x of list) { const h = hoursOf(x.id); if (!h) continue; hcount.reg++; if (h.sat) hcount.sat++; if (h.sun) hcount.sun++; if (h.night) hcount.night++; }
  const withHours = hcount.reg > 0;
  const first = inside.slice(0, 3);
  const qa: QA[] = [
    {
      q: `${s.name}에서 가장 가까운 ${c.name}${josa(c.name, '은', '는')} 어디인가요?`,
      a: `좌표로 잰 직선거리로는 ${first.map((x) => `${x.c.name}(${fmtM(x.m)})`).join(', ')}${first.length > 1 ? ' 순으로 가깝습니다' : '입니다'}. 같은 건물에 있는 기관은 거리가 같게 나오며, 실제 걷는 거리는 출구와 길에 따라 다릅니다.`,
    },
    ...areaFaq(k, `${s.name} 근처`, `${s.name}에서 직선거리 ${NEAR_M}m 안`, list),
  ];
  const others = stationsAround(k, s.lat, s.lng, 1500).filter((o) => o.s.slug !== s.slug && countNear(k, o.s) > 0).slice(0, 12);
  const areas = new Map<string, string>();
  for (const [name] of sgguList) {
    const hit = D.sgguPages().find((p) => p.sggu.items.some((x) => x.id === list.find((y) => y.sggu === name)!.id));
    if (hit) areas.set(D.sgguPath(hit.sido, hit.sggu), `${hit.sggu.fullName} ${c.name} 목록`);
  }

  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: c.name, href: `/${c.slug}` }, { name: '지하철역', href: `/${c.slug}/station` }, { name: s.name, href: path }]} />
      <h1>{s.name} 근처 {c.name}</h1>
      <p className="lead">
        {D.asOfKo()} 기준 {s.lines.join('·')} {label(s)}에서 직선거리 {NEAR_M}m 안에 등록된 {c.main}은 {g.main.length}곳{g.hospital.length > 0 ? `, ${c.hospCaption}은 ${g.hospital.length}곳` : ''}입니다.
        {' '}좌표상 가장 가까운 곳은 {inside[0].c.name}({fmtM(inside[0].m)})입니다.
        {sgguList.length > 1 ? ` 주소로 나누면 ${sgguList.map(([n, v]) => `${n} ${v}곳`).join(', ')}입니다.` : ''}
        {outer.length > 0 ? ` 1km 안으로 넓히면 모두 ${near.length}곳입니다.` : ''}
      </p>

      <KakaoMap
        label={`${s.name} 근처 ${c.name} 위치 지도`}
        points={[{ id: `st-${s.slug}`, name: s.name, lat: s.lat, lng: s.lng, tel: null, addr: s.lines.join(', '), kind: 'station' as const },
          ...list.filter((x) => x.x && x.y).map((x) => ({ id: x.id, name: x.name, lat: x.y!, lng: x.x!, tel: x.tel, addr: x.addr }))]}
      />

      <h2>{s.name}에서 {NEAR_M}m 안의 {c.name}</h2>
      <p className="muted">역에서 가까운 순서입니다. 순위나 추천이 아니며, 거리는 직선거리입니다. 주소를 누르면 위 지도에서 위치를 볼 수 있습니다.</p>
      {withHours && (
        <>
          <p className="muted">
            진료시간 정보가 있는 곳은 {list.length}곳 중 {hcount.reg}곳이며, 이 가운데 토요일 진료 {hcount.sat}곳, 일요일 진료 {hcount.sun}곳, 평일 19시 이후 진료 {hcount.night}곳입니다 ({hoursFetchedAt(k)} 기준).
            {' '}*는 요일마다 끝나는 시간이 다르다는 뜻이고, (중)은 심평원에 없어 국립중앙의료원 병·의원 찾기 자료로 채운 시간입니다.{hoursPartial(k) ? ' 진료시간은 기관이 많아 며칠에 걸쳐 나눠 받고 있어 아직 일부만 반영되었습니다.' : ''}
          </p>
          <HoursFilter counts={hcount} />
        </>
      )}
      <div className="hf-scope"><ClinicTable k={k} list={list} caption={`${s.name}에서 직선거리 ${NEAR_M}m 안의 ${c.name}`} showType showSggu={sgguList.length > 1} mapLinked showHours={withHours} dist={dist} hideOpened /></div>

      {outer.length > 0 && (
        <>
          <h2>{NEAR_M}m에서 {WIDE_M / 1000}km 사이</h2>
          {inside.length < 10 ? (
            <ClinicTable k={k} list={outer.slice(0, 50).map((x) => x.c)} caption={`${s.name}에서 ${NEAR_M}m 넘고 ${WIDE_M / 1000}km 안인 ${c.name}`} showType dist={dist} hideOpened />
          ) : (
            <p>{s.name}에서 {NEAR_M}m 넘고 {WIDE_M / 1000}km 안인 곳은 {outer.length}곳입니다. 아래 가까운 역이나 지역 목록에서 볼 수 있습니다.</p>
          )}
        </>
      )}

      <Faq qa={qa} />

      {others.length > 0 && (
        <>
          <h2>가까운 다른 역</h2>
          <ul className="grid">
            {others.map((o) => <li key={o.s.slug}><Link href={stationPath(k, o.s)}>{o.s.name} <span>{countNear(k, o.s)}곳</span></Link></li>)}
          </ul>
        </>
      )}
      {areas.size > 0 && <p>{[...areas.entries()].map(([href, name], i) => <span key={href}>{i > 0 && ' · '}<Link href={href}>{name}</Link></span>)}</p>}
      <Source k={k} />
      <StationSource />

      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: c.name, item: `${SITE_URL}/${c.slug}` },
          { '@type': 'ListItem', position: 2, name: `지하철역 근처 ${c.name}`, item: `${SITE_URL}/${c.slug}/station` },
          { '@type': 'ListItem', position: 3, name: s.name, item: url },
        ],
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'ItemList', name: `${s.name}에서 직선거리 ${NEAR_M}m 안의 ${c.name}`, url,
        numberOfItems: list.length, itemListOrder: 'https://schema.org/ItemListOrderAscending', description: '역에서 가까운 순 (직선거리)',
        itemListElement: inside.map((x, i) => ({
          '@type': 'ListItem', position: i + 1,
          item: {
            '@type': k === 'dental' ? 'Dentist' : 'MedicalClinic', name: x.c.name, telephone: x.c.tel ?? undefined, url: homeUrl(x.c.url),
            address: { '@type': 'PostalAddress', streetAddress: x.c.addr, addressLocality: x.c.sggu, addressRegion: x.c.sido, addressCountry: 'KR' },
            geo: { '@type': 'GeoCoordinates', latitude: x.c.y, longitude: x.c.x },
          },
        })),
      }} />
    </>
  );
}

export function stationIndexMetadata(k: DeptKey): Metadata {
  const D = dept(k); const c = D.cfg;
  return {
    title: `지하철역 근처 ${c.name} (전국 ${stationPages(k).length}개 역)`,
    description: `${D.asOfKo()} 기준 전국 지하철·전철역에서 직선거리 ${NEAR_M}m 안에 있는 ${c.main}과 ${c.hosp} 수. 역 이름을 누르면 거리, 주소, 전화, 진료시간을 볼 수 있습니다.`,
    alternates: { canonical: `/${c.slug}/station` },
  };
}

export function StationIndex({ k }: { k: DeptKey }) {
  if (!hasDept(k)) notFound();
  const D = dept(k); const c = D.cfg;
  const pages = stationPages(k).map((s) => ({ s, n: countNear(k, s) }));
  const bySido = new Map<string, typeof pages>();
  for (const x of pages) { const a = bySido.get(x.s.sido) ?? []; a.push(x); bySido.set(x.s.sido, a); }
  const groups = [...bySido.entries()].sort((a, b) => b[1].length - a[1].length);
  const most = [...pages].sort((a, b) => b.n - a.n)[0];
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: c.name, href: `/${c.slug}` }, { name: '지하철역', href: `/${c.slug}/station` }]} />
      <h1>지하철역 근처 {c.name}</h1>
      <p className="lead">
        {D.asOfKo()} 기준 전국 지하철·전철역 {STATIONS.length}곳 가운데 직선거리 {NEAR_M}m 안에 {orgsOf(c)}({c.main}, {c.hosp})이 한 곳 이상 있는 역은 {pages.length}곳입니다.
        {' '}{NEAR_M}m 안의 {c.name}{josa(c.name, '이', '가')} 가장 많은 역은 {most.s.name}({most.n}곳)입니다. 역 이름을 누르면 역에서 가까운 순서로 볼 수 있습니다.
      </p>
      <p className="muted">숫자는 역에서 직선거리 {NEAR_M}m 안의 {c.main}과 {c.hosp} 수입니다. 역은 시도별 가나다순이고, 시도는 가까운 의료기관 주소로 나눴습니다.</p>
      {groups.map(([sido, rows]) => (
        <section key={sido}>
          <h2>{sido} ({rows.length}개 역)</h2>
          <ul className="grid">
            {rows.sort((a, b) => a.s.name.localeCompare(b.s.name, 'ko')).map(({ s, n }) => <li key={s.slug}><Link href={stationPath(k, s)} prefetch={false}>{s.name} <span>{n}곳</span></Link></li>)}
          </ul>
        </section>
      ))}
      <Source k={k} />
      <StationSource />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: c.name, item: `${SITE_URL}/${c.slug}` },
          { '@type': 'ListItem', position: 2, name: `지하철역 근처 ${c.name}`, item: `${SITE_URL}/${c.slug}/station` },
        ],
      }} />
    </>
  );
}
