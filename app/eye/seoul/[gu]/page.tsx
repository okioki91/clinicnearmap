import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FETCHED_AT, SITE_URL, asOfKo, group, guBySlug, seoulGus, year } from '../../../../lib/data';
import { ClinicTable, Crumbs, JsonLd, SourceNote } from '../../../../components/ui';

export const dynamicParams = false;
export function generateStaticParams() {
  return seoulGus().map((g) => ({ gu: g.slug }));
}

type Props = { params: Promise<{ gu: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const gu = guBySlug((await params).gu);
  if (!gu) return {};
  const g = group(gu.items);
  return {
    title: `${gu.name} 안과 목록 ${g.eye.length}곳`,
    description: `${asOfKo()} 기준 서울 ${gu.name}의 안과의원 ${g.eye.length}곳과 안과 진료 병원 ${g.hospital.length}곳의 주소, 전화, 개설일. 건강보험심사평가원 공공데이터.`,
    alternates: { canonical: `/eye/seoul/${gu.slug}` },
  };
}

export default async function GuPage({ params }: Props) {
  const gu = guBySlug((await params).gu);
  if (!gu) notFound();
  const g = group(gu.items);
  const thisYear = Number(FETCHED_AT.slice(0, 4));
  const recent = g.eye.filter((c) => (year(c.opened) ?? 0) >= thisYear - 2).length;
  const dongCount = new Map<string, number>();
  for (const c of g.eye) if (c.dong) dongCount.set(c.dong, (dongCount.get(c.dong) ?? 0) + 1);
  const topDong = [...dongCount.entries()].sort((a, b) => b[1] - a[1])[0];
  const others = seoulGus().filter((x) => x.slug !== gu.slug).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  const url = `${SITE_URL}/eye/seoul/${gu.slug}`;
  const csv = `/data/eye-seoul-${gu.slug}.csv`;

  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '안과', href: '/eye' }, { name: '서울', href: '/eye/seoul' }, { name: gu.name, href: `/eye/seoul/${gu.slug}` }]} />
      <h1>서울 {gu.name} 안과 목록</h1>
      <p className="lead">
        {asOfKo()} 기준 서울 {gu.name}에 등록된 안과의원은 {g.eye.length}곳입니다.
        {topDong ? ` 가장 많이 모인 동은 ${topDong[0]}(${topDong[1]}곳)이고,` : ''} {thisYear - 2}년 이후 문을 연 곳은 {recent}곳입니다.
        안과 진료과목이 있는 병원급 의료기관은 {g.hospital.length}곳입니다.
      </p>

      <h2>{gu.name} 안과의원</h2>
      <ClinicTable list={g.eye} caption={`${gu.name} 안과의원`} />

      <h2>{gu.name} 안과 진료 병원</h2>
      <ClinicTable list={g.hospital} caption={`${gu.name} 안과 진료과목이 있는 병원급 의료기관`} showType />

      {g.other.length > 0 && (
        <details>
          <summary>안과를 진료과목으로 함께 등록한 기타 기관 {g.other.length}곳</summary>
          <p className="muted">이름에 안과를 표시하지 않았지만 진료과목 목록에 안과가 들어 있는 의원 등입니다. 안과 진료를 실제로 하는지는 기관에 확인하세요.</p>
          <ClinicTable list={g.other} caption={`${gu.name} 기타 기관`} showType />
        </details>
      )}

      <p><a href={csv} download>이 페이지의 목록 내려받기 (CSV)</a></p>
      <SourceNote />

      <h2>서울 다른 구 안과</h2>
      <ul className="grid">
        {others.map((o) => <li key={o.slug}><Link href={`/eye/seoul/${o.slug}`}>{o.name}</Link></li>)}
      </ul>

      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: '안과', item: `${SITE_URL}/eye` },
          { '@type': 'ListItem', position: 2, name: '서울', item: `${SITE_URL}/eye/seoul` },
          { '@type': 'ListItem', position: 3, name: gu.name, item: url },
        ],
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'ItemList', name: `서울 ${gu.name} 안과의원`, url,
        numberOfItems: g.eye.length, itemListOrder: 'https://schema.org/ItemListUnordered',
        itemListElement: g.eye.map((c, i) => ({
          '@type': 'ListItem', position: i + 1,
          item: {
            '@type': 'MedicalClinic', name: c.name, telephone: c.tel ?? undefined, url: c.url ?? undefined,
            address: { '@type': 'PostalAddress', streetAddress: c.addr, addressLocality: gu.name, addressRegion: '서울특별시', addressCountry: 'KR' },
            geo: c.x && c.y ? { '@type': 'GeoCoordinates', latitude: c.y, longitude: c.x } : undefined,
          },
        })),
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset', name: `서울 ${gu.name} 안과 의료기관 목록`,
        description: `건강보험심사평가원 병원정보서비스 기준 서울 ${gu.name}의 안과 진료과목 등록 의료기관`,
        url, dateModified: FETCHED_AT, inLanguage: 'ko', spatialCoverage: `서울특별시 ${gu.name}`,
        isBasedOn: 'https://www.data.go.kr/data/15001698/openapi.do', license: 'https://www.kogl.or.kr/info/licenseType1.do',
        distribution: { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE_URL}${csv}` },
      }} />
    </>
  );
}
