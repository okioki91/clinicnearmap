import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FETCHED_AT, SITE_URL, asOfKo, csvName, group, homeUrl, sgguPages, sgguPath, year } from '../../../../lib/data';
import { ClinicTable, Crumbs, JsonLd, SourceNote } from '../../../../components/ui';
import { pricesFor, won } from '../../../../lib/nonpay';
import { HOURS_FETCHED_AT, hasHoursData, hoursOf } from '../../../../lib/hours';
import HoursFilter from '../../../../components/HoursFilter';
import KakaoMap from '../../../../components/KakaoMap';

export const dynamicParams = false;
export function generateStaticParams() {
  return sgguPages().map(({ sido, sggu }) => ({ sido: sido.slug, sggu: sggu.slug }));
}

type Props = { params: Promise<{ sido: string; sggu: string }> };
const find = async (params: Props['params']) => {
  const p = await params;
  return sgguPages().find((x) => x.sido.slug === p.sido && x.sggu.slug === p.sggu);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await find(params);
  if (!f) return {};
  const g = group(f.sggu.items);
  return {
    title: `${f.sggu.fullName} 안과 목록 ${g.eye.length}곳`,
    description: `${asOfKo()} 기준 ${f.sggu.fullName}의 안과의원 ${g.eye.length}곳과 안과 진료 병원 ${g.hospital.length}곳의 주소, 전화, 개설일. 건강보험심사평가원 공공데이터.`,
    alternates: { canonical: sgguPath(f.sido, f.sggu) },
  };
}

export default async function SgguPage({ params }: Props) {
  const f = await find(params);
  if (!f) notFound();
  const { sido, sggu } = f;
  const g = group(sggu.items);
  const thisYear = Number(FETCHED_AT.slice(0, 4));
  const recent = g.eye.filter((c) => (year(c.opened) ?? 0) >= thisYear - 2).length;
  const dongCount = new Map<string, number>();
  for (const c of g.eye) if (c.dong) dongCount.set(c.dong, (dongCount.get(c.dong) ?? 0) + 1);
  const topDong = [...dongCount.entries()].sort((a, b) => b[1] - a[1])[0];
  const others = sido.sggus.filter((x) => x.hasPage && x.slug !== sggu.slug);
  const path = sgguPath(sido, sggu);
  const url = `${SITE_URL}${path}`;
  const csv = `/data/${csvName(sido, sggu)}`;
  const withHours = hasHoursData();
  const hcount = { sat: 0, sun: 0, night: 0, reg: 0 };
  if (withHours) for (const c of [...g.eye, ...g.hospital]) { const h = hoursOf(c.id); if (!h) continue; hcount.reg++; if (h.sat) hcount.sat++; if (h.sun) hcount.sun++; if (h.night) hcount.night++; }

  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '안과', href: '/eye' }, { name: sido.name, href: `/eye/${sido.slug}` }, { name: sggu.name, href: path }]} />
      <h1>{sggu.fullName} 안과 목록</h1>
      <p className="lead">
        {asOfKo()} 기준 {sggu.fullName}에 등록된 안과의원은 {g.eye.length}곳입니다.
        {topDong && topDong[1] > 1 ? ` 가장 많이 모인 동은 ${topDong[0]}(${topDong[1]}곳)이고,` : ''} {thisYear - 2}년 이후 문을 연 곳은 {recent}곳입니다.
        안과 진료과목이 있는 병원급 의료기관은 {g.hospital.length}곳입니다.
      </p>

      <KakaoMap
        label={`${sggu.fullName} 안과 위치 지도`}
        points={[...g.eye, ...g.hospital].filter((c) => c.x && c.y).map((c) => ({ id: c.id, name: c.name, lat: c.y!, lng: c.x!, tel: c.tel, addr: c.addr }))}
      />

      <h2>{sggu.name} 안과의원</h2>
      {withHours && (
        <>
          <p className="muted">
            진료시간 정보가 있는 곳은 안과의원과 병원급 {g.eye.length + g.hospital.length}곳 중 {hcount.reg}곳이며, 이 가운데 토요일 진료 {hcount.sat}곳, 일요일 진료 {hcount.sun}곳,
            평일 19시 이후 진료 {hcount.night}곳입니다 ({HOURS_FETCHED_AT} 기준). 일요일 표시가 없으면 일요일 휴진이고, *는 요일마다 끝나는 시간이 다르다는 뜻이고, (업)은 심평원에 등록되지 않아 운영자가 직접 확인해 추가한 시간입니다. 등록하지 않은 기관은 걸러 볼 때 빠지니 전화로 확인하세요.
          </p>
          <HoursFilter counts={hcount} />
        </>
      )}
      <div className="hf-scope"><ClinicTable list={g.eye} caption={`${sggu.fullName} 안과의원`} mapLinked showHours={withHours} /></div>

      <h2>{sggu.name} 안과 진료 병원</h2>
      <div className="hf-scope"><ClinicTable list={g.hospital} caption={`${sggu.fullName} 안과 진료과목이 있는 병원급 의료기관`} showType mapLinked showHours={withHours} /></div>

      {(() => {
        const prices = pricesFor(new Set(g.hospital.map((c) => c.id)));
        if (!prices.length) return null;
        return (
          <>
            <h3>병원급 안과 비급여 금액</h3>
            <p className="muted">위 병원급 의료기관이 건강보험심사평가원에 공개한 금액입니다. 안과의원(의원급) 금액은 공개 자료에 없습니다.</p>
            <div className="table-wrap">
              <table>
                <caption>{sggu.fullName} 병원급 안과 비급여 금액</caption>
                <thead><tr><th>항목</th><th>기관명</th><th>금액</th></tr></thead>
                <tbody>
                  {prices.flatMap((p) => p.rows.map((r) => (
                    <tr key={p.key + r.clinic.id}>
                      <td><Link href={`/eye/price/${p.key}`}>{p.label}</Link></td>
                      <td>{r.clinic.name}</td>
                      <td>{r.min === r.max ? won(r.min) : `${won(r.min)} ~ ${won(r.max)}`}</td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </>
        );
      })()}

      {g.other.length > 0 && (
        <details>
          <summary>안과를 진료과목으로 함께 등록한 기타 기관 {g.other.length}곳</summary>
          <p className="muted">이름에 안과를 표시하지 않았지만 진료과목 목록에 안과가 들어 있는 의원 등입니다. 안과 진료를 실제로 하는지는 기관에 확인하세요.</p>
          <ClinicTable list={g.other} caption={`${sggu.fullName} 기타 기관`} showType />
        </details>
      )}

      <p><a href={csv} download>이 페이지의 목록 내려받기 (CSV)</a></p>
      <SourceNote />

      {others.length > 0 && (
        <>
          <h2>{sido.name} 다른 지역 안과</h2>
          <ul className="grid">
            {others.map((o) => <li key={o.slug}><Link href={sgguPath(sido, o)}>{o.name}</Link></li>)}
          </ul>
        </>
      )}

      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: '안과', item: `${SITE_URL}/eye` },
          { '@type': 'ListItem', position: 2, name: sido.name, item: `${SITE_URL}/eye/${sido.slug}` },
          { '@type': 'ListItem', position: 3, name: sggu.name, item: url },
        ],
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'ItemList', name: `${sggu.fullName} 안과의원`, url,
        numberOfItems: g.eye.length, itemListOrder: 'https://schema.org/ItemListUnordered',
        itemListElement: g.eye.map((c, i) => ({
          '@type': 'ListItem', position: i + 1,
          item: {
            '@type': 'MedicalClinic', name: c.name, telephone: c.tel ?? undefined, url: homeUrl(c.url),
            address: { '@type': 'PostalAddress', streetAddress: c.addr, addressLocality: sggu.name, addressRegion: sido.name, addressCountry: 'KR' },
            geo: c.x && c.y ? { '@type': 'GeoCoordinates', latitude: c.y, longitude: c.x } : undefined,
          },
        })),
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset', name: `${sggu.fullName} 안과 의료기관 목록`,
        description: `건강보험심사평가원 병원정보서비스 기준 ${sggu.fullName}의 안과 진료과목 등록 의료기관`,
        url, dateModified: FETCHED_AT, inLanguage: 'ko', spatialCoverage: sggu.fullName,
        isBasedOn: 'https://www.data.go.kr/data/15001698/openapi.do', license: 'https://www.kogl.or.kr/info/licenseType1.do',
        distribution: { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE_URL}${csv}` },
      }} />
    </>
  );
}
