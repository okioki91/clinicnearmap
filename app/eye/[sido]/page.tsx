import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FETCHED_AT, SITE_URL, asOfKo, group, sgguPath, sidoBySlug, sidos } from '../../../lib/data';
import { ClinicTable, Crumbs, JsonLd, SourceNote } from '../../../components/ui';

export const dynamicParams = false;
export function generateStaticParams() {
  return sidos().map((s) => ({ sido: s.slug }));
}

type Props = { params: Promise<{ sido: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = sidoBySlug((await params).sido);
  if (!s) return {};
  const g = group(s.items);
  return {
    title: `${s.name} 안과 의료기관 수와 목록 (안과의원 ${g.eye.length}곳)`,
    description: `${asOfKo()} 기준 ${s.name} 시군구별 안과의원 수와 목록. 건강보험심사평가원 공공데이터.`,
    alternates: { canonical: `/eye/${s.slug}` },
  };
}

export default async function SidoPage({ params }: Props) {
  const s = sidoBySlug((await params).sido);
  if (!s) notFound();
  const all = group(s.items);
  const rows = s.sggus.map((x) => ({ ...x, g: group(x.items) }));
  const ranked = [...rows].sort((a, b) => b.g.eye.length - a.g.eye.length);
  const single = s.sggus.length === 1;
  const small = rows.filter((x) => !x.hasPage);
  const smallList = small.flatMap((x) => [...x.g.eye, ...x.g.hospital]);
  const url = `${SITE_URL}/eye/${s.slug}`;
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '안과', href: '/eye' }, { name: s.name, href: `/eye/${s.slug}` }]} />
      <h1>{s.name} 안과 의료기관</h1>
      <p className="lead">
        {asOfKo()} 기준 {s.name}의 안과의원은 {all.eye.length.toLocaleString()}곳이고, 안과 진료과목이 있는 병원급 의료기관은 {all.hospital.length}곳입니다.
        {!single && ` 안과의원이 가장 많은 곳은 ${ranked[0].name}(${ranked[0].g.eye.length}곳)입니다.`}
      </p>

      {single ? (
        <>
          <h2>{s.name} 안과의원</h2>
          <ClinicTable list={all.eye} caption={`${s.name} 안과의원`} />
          <h2>{s.name} 안과 진료 병원</h2>
          <ClinicTable list={all.hospital} caption={`${s.name} 안과 진료과목이 있는 병원급 의료기관`} showType />
        </>
      ) : (
        <>
          <ul className="grid">
            {rows.filter((x) => x.hasPage).map((x) => (
              <li key={x.slug}><Link href={sgguPath(s, x)}>{x.name} 안과 <span>{x.g.eye.length}곳</span></Link></li>
            ))}
          </ul>
          <h2>시군구별 안과 의료기관 수</h2>
          <div className="table-wrap">
            <table>
              <caption>{s.name} 시군구별 안과 의료기관 수 (안과의원 많은 순)</caption>
              <thead><tr><th scope="col">시군구</th><th scope="col" className="num">안과의원</th><th scope="col" className="num">병원급(안과 진료)</th><th scope="col" className="num">기타</th></tr></thead>
              <tbody>
                {ranked.map((x) => (
                  <tr key={x.code}>
                    <td>{x.hasPage ? <Link href={sgguPath(s, x)}>{x.name}</Link> : x.name}</td>
                    <td className="num">{x.g.eye.length}</td>
                    <td className="num">{x.g.hospital.length}</td>
                    <td className="num">{x.g.other.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {smallList.length > 0 && (
            <>
              <h2>안과의원이 3곳 미만인 지역의 안과</h2>
              <p className="muted">{small.map((x) => x.name).join(', ')}은 따로 페이지를 두지 않고 여기에 모았습니다.</p>
              <ClinicTable list={smallList} caption={`${s.name} 소규모 지역 안과 의료기관`} showType showSggu />
            </>
          )}
        </>
      )}

      <SourceNote />
      <h2>다른 시도 안과</h2>
      <ul className="grid">
        {sidos().filter((o) => o.slug !== s.slug).map((o) => <li key={o.slug}><Link href={`/eye/${o.slug}`}>{o.name}</Link></li>)}
      </ul>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset', name: `${s.name} 시군구별 안과 의료기관 수`,
        description: `건강보험심사평가원 병원정보서비스 기준 ${s.name}의 안과의원, 병원급 안과 진료기관 수`,
        url, dateModified: FETCHED_AT, inLanguage: 'ko', spatialCoverage: s.name,
        isBasedOn: 'https://www.data.go.kr/data/15001698/openapi.do', license: 'https://www.kogl.or.kr/info/licenseType1.do',
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: '안과', item: `${SITE_URL}/eye` },
          { '@type': 'ListItem', position: 2, name: s.name, item: url },
        ],
      }} />
    </>
  );
}
