import type { Metadata } from 'next';
import Link from 'next/link';
import { FETCHED_AT, SITE_URL, asOfKo, group, seoul, seoulGus } from '../../../lib/data';
import { Crumbs, JsonLd, SourceNote } from '../../../components/ui';

export const metadata: Metadata = {
  title: '서울 안과 의료기관 수 (구별)',
  description: `${asOfKo()} 기준 서울 25개 구의 안과의원 수와 목록. 건강보험심사평가원 공공데이터.`,
  alternates: { canonical: '/eye/seoul' },
};

export default function SeoulEye() {
  const all = group(seoul());
  const gus = seoulGus().map((g) => ({ ...g, g: group(g.items) })).sort((a, b) => b.g.eye.length - a.g.eye.length);
  const top = gus[0];
  const low = gus[gus.length - 1];
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '안과', href: '/eye' }, { name: '서울', href: '/eye/seoul' }]} />
      <h1>서울 안과 의료기관 수</h1>
      <p className="lead">
        {asOfKo()} 기준 서울의 안과의원은 {all.eye.length.toLocaleString()}곳입니다. 가장 많은 구는 {top.name}({top.g.eye.length}곳),
        가장 적은 구는 {low.name}({low.g.eye.length}곳)입니다.
      </p>
      <ul className="grid">
        {[...gus].sort((a, b) => a.name.localeCompare(b.name, 'ko')).map((g) => (
          <li key={g.slug}><Link href={`/eye/seoul/${g.slug}`}>{g.name} 안과 <span>{g.g.eye.length}곳</span></Link></li>
        ))}
      </ul>
      <h2>구별 안과 의료기관 수</h2>
      <div className="table-wrap">
        <table>
          <caption>서울 구별 안과 의료기관 수 (안과의원 많은 순)</caption>
          <thead><tr><th scope="col">구</th><th scope="col" className="num">안과의원</th><th scope="col" className="num">병원급(안과 진료)</th><th scope="col" className="num">기타</th></tr></thead>
          <tbody>
            {gus.map((g) => (
              <tr key={g.slug}>
                <td><Link href={`/eye/seoul/${g.slug}`}>{g.name}</Link></td>
                <td className="num">{g.g.eye.length}</td>
                <td className="num">{g.g.hospital.length}</td>
                <td className="num">{g.g.other.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SourceNote />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset', name: '서울 구별 안과 의료기관 수',
        description: '건강보험심사평가원 병원정보서비스 기준 서울 25개 구의 안과의원, 병원급 안과 진료기관 수',
        url: `${SITE_URL}/eye/seoul`, dateModified: FETCHED_AT, inLanguage: 'ko', spatialCoverage: '서울특별시',
        isBasedOn: 'https://www.data.go.kr/data/15001698/openapi.do', license: 'https://www.kogl.or.kr/info/licenseType1.do',
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: '안과', item: `${SITE_URL}/eye` },
          { '@type': 'ListItem', position: 2, name: '서울', item: `${SITE_URL}/eye/seoul` },
        ],
      }} />
    </>
  );
}
