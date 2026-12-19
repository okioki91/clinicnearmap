import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DATASET_ORG, SITE_URL, homeUrl, year } from '../../lib/data';
import { dept, type DeptKey, orgsOf } from '../../lib/dept';
import { ClinicTable, Crumbs, JsonLd } from '../ui';
import { priceSido, priceSidoPath, pricesFor, won } from '../../lib/nonpay';
import { hoursFetchedAt, hoursOf, hoursPartial } from '../../lib/hours';
import { areaFaq } from '../../lib/faq';
import { countNear, stationPath, stationsOf } from '../../lib/station';
import { diseaseIndexPath, localPath, localsInSggu } from '../../lib/disease';
import DongFilter from '../DongFilter';
import Faq from '../Faq';
import HoursFilter from '../HoursFilter';
import KakaoMap from '../KakaoMap';
import { Source } from './Hub';

export const sgguParams = (k: DeptKey) => dept(k).sgguPages().map(({ sido, sggu }) => ({ sido: sido.slug, sggu: sggu.slug }));
const find = (k: DeptKey, p: { sido: string; sggu: string }) => dept(k).sgguPages().find((x) => x.sido.slug === p.sido && x.sggu.slug === p.sggu);

export function sgguMetadata(k: DeptKey, p: { sido: string; sggu: string }): Metadata {
  const D = dept(k); const f = find(k, p);
  if (!f) return {};
  const g = D.group(f.sggu.items);
  return {
    title: `${f.sggu.fullName} ${D.cfg.name} 목록 ${g.main.length}곳`,
    description: `${D.asOfKo()} 기준 ${f.sggu.fullName}의 ${D.cfg.main} ${g.main.length}곳과 ${D.cfg.hosp} ${g.hospital.length}곳의 주소, 전화, 개설일. 건강보험심사평가원 공공데이터.`,
    alternates: { canonical: D.sgguPath(f.sido, f.sggu) },
  };
}

export default function SgguPage({ k, p }: { k: DeptKey; p: { sido: string; sggu: string } }) {
  const D = dept(k); const c = D.cfg;
  const f = find(k, p);
  if (!f) notFound();
  const { sido, sggu } = f;
  const g = D.group(sggu.items);
  const thisYear = Number(D.FETCHED_AT.slice(0, 4));
  const recent = g.main.filter((x) => (year(x.opened) ?? 0) >= thisYear - 2).length;
  const dongCount = new Map<string, number>();
  for (const x of g.main) if (x.dong) dongCount.set(x.dong, (dongCount.get(x.dong) ?? 0) + 1);
  const topDong = [...dongCount.entries()].sort((a, b) => b[1] - a[1])[0];
  const others = sido.sggus.filter((x) => x.hasPage && x.slug !== sggu.slug);
  const path = D.sgguPath(sido, sggu);
  const url = `${SITE_URL}${path}`;
  const dongAll = new Map<string, number>();
  for (const x of g.main) dongAll.set(x.dong ?? '기타', (dongAll.get(x.dong ?? '기타') ?? 0) + 1);
  const dongPins = new Map<string, number>();
  for (const x of g.main) if (x.x && x.y) dongPins.set(x.dong ?? '기타', (dongPins.get(x.dong ?? '기타') ?? 0) + 1);
  const dongCards = [...dongAll.entries()].map(([name, count]) => ({ name, count, pins: dongPins.get(name) ?? 0 })).sort((a, b) => (a.name === '기타' ? 1 : b.name === '기타' ? -1 : a.name.localeCompare(b.name, 'ko')));
  const csv = `/data/${D.csvName(sido, sggu)}`;
  const hcount = { sat: 0, sun: 0, night: 0, reg: 0 };
  for (const x of [...g.main, ...g.hospital]) { const h = hoursOf(x.id); if (!h) continue; hcount.reg++; if (h.sat) hcount.sat++; if (h.sun) hcount.sun++; if (h.night) hcount.night++; }
  const withHours = hcount.reg > 0;
  const prices = pricesFor(k, new Set(g.hospital.map((x) => x.id)));
  const qa = areaFaq(k, sggu.fullName, sggu.fullName, sggu.items);
  const dz = localsInSggu(k, sggu.code);
  const stations = stationsOf(k, new Set([...g.main, ...g.hospital].map((x) => x.id)));

  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: c.name, href: `/${c.slug}` }, { name: sido.name, href: D.sidoPath(sido) }, { name: sggu.name, href: path }]} />
      <h1>{sggu.fullName} {c.name} 목록</h1>
      <p className="lead">
        {D.asOfKo()} 기준 {sggu.fullName}에 등록된 {c.main}은 {g.main.length}곳입니다.
        {topDong && topDong[1] > 1 ? ` 가장 많이 모인 동은 ${topDong[0]}(${topDong[1]}곳)이고,` : ''} {thisYear - 2}년 이후 문을 연 곳은 {recent}곳입니다.
        {' '}{c.hospCaption}은 {g.hospital.length}곳입니다.
      </p>

      <KakaoMap
        label={`${sggu.fullName} ${c.name} 위치 지도`}
        points={[
          ...g.main.filter((x) => x.x && x.y).map((x) => ({ id: x.id, name: x.name, lat: x.y!, lng: x.x!, tel: x.tel, addr: x.addr, group: x.dong ?? '기타' })),
          ...g.hospital.filter((x) => x.x && x.y).map((x) => ({ id: x.id, name: x.name, lat: x.y!, lng: x.x!, tel: x.tel, addr: x.addr })),
        ]}
      />

      <h2>{sggu.name} {c.main}</h2>
      {dongCards.length > 1 && (
        <>
          <p className="muted">동 이름을 누르면 위 지도와 아래 표에 그 동의 {c.main}만 보입니다. 가나다순입니다.</p>
          <DongFilter dongs={dongCards} unit={c.name} label={`${sggu.fullName} 동별 ${c.main} 수`} />
        </>
      )}
      {withHours && (
        <>
          <p className="muted">
            진료시간 정보가 있는 곳은 {c.main}과 {c.hosp} {g.main.length + g.hospital.length}곳 중 {hcount.reg}곳이며, 이 가운데 토요일 진료 {hcount.sat}곳, 일요일 진료 {hcount.sun}곳,
            평일 19시 이후 진료 {hcount.night}곳입니다 ({hoursFetchedAt(k)} 기준). 일요일 표시가 없으면 일요일 휴진이고, *는 요일마다 끝나는 시간이 다르다는 뜻이고, (업)은 심평원에 등록되지 않아 운영자가 직접 확인해 추가한 시간이고, (중)은 심평원에 없어 국립중앙의료원 병·의원 찾기 자료로 채운 시간입니다. 등록하지 않은 기관은 걸러 볼 때 빠지니 전화로 확인하세요.{hoursPartial(k) ? ' 진료시간은 기관이 많아 며칠에 걸쳐 나눠 받고 있어 아직 일부만 반영되었습니다.' : ''}
          </p>
          <HoursFilter counts={hcount} />
        </>
      )}
      <div className="hf-scope" data-dong-scope=""><ClinicTable k={k} list={g.main} caption={`${sggu.fullName} ${c.main}`} mapLinked showHours={withHours} /></div>

      <h2>{sggu.name} {c.hosp}</h2>
      <div className="hf-scope"><ClinicTable k={k} list={g.hospital} caption={`${sggu.fullName} ${c.hospCaption}`} showType mapLinked showHours={withHours} /></div>

      {prices.length > 0 && (
        <>
          <h3>{c.hosp} 비급여 금액</h3>
          <p className="muted">위 {c.hosp}이 건강보험심사평가원에 공개한 금액입니다. {c.main}(의원급) 금액은 공개 자료에 없습니다.</p>
          <div className="table-wrap">
            <table>
              <caption>{sggu.fullName} {c.hosp} 비급여 금액</caption>
              <thead><tr><th>항목</th><th>기관명</th><th>금액</th></tr></thead>
              <tbody>
                {prices.flatMap((pg) => pg.rows.map((r) => (
                  <tr key={pg.key + r.clinic.id}>
                    <td><Link href={`/${c.slug}/price/${pg.key}`}>{pg.label}</Link></td>
                    <td>{r.clinic.name}</td>
                    <td>{r.min === r.max ? won(r.min) : `${won(r.min)} ~ ${won(r.max)}`}</td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {priceSido(k, sido.slug) && (
        <p><Link href={priceSidoPath(k, sido.slug)}>{sido.name} {c.name} 비급여 진료비 모아 보기 ({c.hosp} {priceSido(k, sido.slug)!.hospitals}곳) →</Link></p>
      )}

      {g.other.length > 0 && (
        <details>
          <summary>{c.other} {g.other.length}곳</summary>
          <p className="muted">{c.otherDesc}</p>
          <ClinicTable k={k} list={g.other} caption={`${sggu.fullName} 기타 기관`} showType />
        </details>
      )}

      <p><a href={csv} download>이 페이지의 목록 내려받기 (CSV)</a></p>
      <Source k={k} />

      <Faq qa={qa} />

      {dz.length > 0 && (
        <>
          <h2>{sggu.name} {c.name} 질병으로 찾기</h2>
          <p className="muted">심평원이 공개한 의원별 다빈도 질병 5개에 그 질병이 들어간 {c.main} 수입니다. 순위나 추천이 아닙니다. <Link href={diseaseIndexPath(k)}>질병으로 찾기 안내</Link></p>
          <ul className="grid">
            {dz.map(({ d, l }) => <li key={d.slug}><Link href={localPath(k, d, l)} prefetch={false}>{d.name} <span>{l.clinics.length}곳</span></Link></li>)}
          </ul>
        </>
      )}

      {stations.length > 0 && (
        <>
          <h2>{sggu.name} 지하철역 근처 {c.name}</h2>
          <p className="muted">역에서 직선거리 500m 안의 {c.main}과 {c.hosp} 수입니다. 다른 시군구에 있는 기관도 함께 셉니다.</p>
          <ul className="grid">
            {stations.map((st) => <li key={st.slug}><Link href={stationPath(k, st)} prefetch={false}>{st.name} <span>{countNear(k, st)}곳</span></Link></li>)}
          </ul>
        </>
      )}

      {others.length > 0 && (
        <>
          <h2>{sido.name} 다른 지역 {c.name}</h2>
          <ul className="grid">
            {others.map((o) => <li key={o.slug}><Link href={D.sgguPath(sido, o)}>{o.name}</Link></li>)}
          </ul>
        </>
      )}

      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: c.name, item: `${SITE_URL}/${c.slug}` },
          { '@type': 'ListItem', position: 2, name: sido.name, item: `${SITE_URL}${D.sidoPath(sido)}` },
          { '@type': 'ListItem', position: 3, name: sggu.name, item: url },
        ],
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'ItemList', name: `${sggu.fullName} ${c.main}`, url,
        numberOfItems: g.main.length, itemListOrder: 'https://schema.org/ItemListUnordered',
        itemListElement: g.main.map((x, i) => ({
          '@type': 'ListItem', position: i + 1,
          item: {
            '@type': k === 'dental' ? 'Dentist' : 'MedicalClinic', name: x.name, telephone: x.tel ?? undefined, url: homeUrl(x.url),
            address: { '@type': 'PostalAddress', streetAddress: x.addr, addressLocality: sggu.name, addressRegion: sido.name, addressCountry: 'KR' },
            geo: x.x && x.y ? { '@type': 'GeoCoordinates', latitude: x.y, longitude: x.x } : undefined,
          },
        })),
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset', ...DATASET_ORG, name: `${sggu.fullName} ${orgsOf(c)} 목록`,
        description: `${D.asOfKo()} 기준 건강보험심사평가원 병원정보서비스에 등록된 ${sggu.fullName}의 ${orgsOf(c)} 목록입니다. ${c.main} ${g.main.length}곳과 ${c.hospCaption} ${g.hospital.length}곳의 주소, 전화, 개설일, 의사 수를 담았습니다.`,
        url, dateModified: D.FETCHED_AT, inLanguage: 'ko', spatialCoverage: sggu.fullName,
        isBasedOn: 'https://www.data.go.kr/data/15001698/openapi.do', license: 'https://www.kogl.or.kr/info/licenseType1.do',
        distribution: { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE_URL}${csv}` },
      }} />
    </>
  );
}
