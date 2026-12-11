import type { Metadata } from 'next';
import Link from 'next/link';
import { ALL, FETCHED_AT, SITE_URL, asOfKo, group, sidos } from '../../lib/data';
import { Crumbs, JsonLd, SourceNote } from '../../components/ui';

export const metadata: Metadata = {
  title: '전국 안과 의료기관 수 (시도별)',
  description: `${asOfKo()} 기준 시도별 안과의원과 안과 진료 병원 수. 건강보험심사평가원 공공데이터.`,
  alternates: { canonical: '/eye' },
};

const slugOf = (code: string) => sidos().find((s) => s.code === code)?.slug ?? code;

export default function EyeHub() {
  const bySido = new Map<string, { code: string; name: string; items: typeof ALL }>();
  for (const c of ALL) {
    const e = bySido.get(c.sidoCode) ?? { code: c.sidoCode, name: c.sido, items: [] };
    e.items.push(c);
    bySido.set(c.sidoCode, e);
  }
  const rows = [...bySido.values()].map((s) => ({ ...s, g: group(s.items) })).sort((a, b) => b.g.eye.length - a.g.eye.length);
  const total = group(ALL);
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '안과', href: '/eye' }]} />
      <h1>전국 안과 의료기관 수</h1>
      <p className="lead">
        {asOfKo()} 기준 전국의 안과의원은 {total.eye.length.toLocaleString()}곳이고, 가장 많은 곳은 {rows[0].name}({rows[0].g.eye.length.toLocaleString()}곳)입니다.
        안과 진료과목이 있는 병원급 의료기관은 {total.hospital.length.toLocaleString()}곳입니다.
      </p>
      <div className="table-wrap">
        <table>
          <caption>시도별 안과 의료기관 수 (안과의원 많은 순)</caption>
          <thead>
            <tr><th scope="col">시도</th><th scope="col" className="num">안과의원</th><th scope="col" className="num">병원급(안과 진료)</th><th scope="col" className="num">안과 진료과목을 함께 등록한 기타 기관</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code}>
                <td><Link href={`/eye/${slugOf(r.code)}`}>{r.name}</Link></td>
                <td className="num">{r.g.eye.length.toLocaleString()}</td>
                <td className="num">{r.g.hospital.length.toLocaleString()}</td>
                <td className="num">{r.g.other.length.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">안과의원은 의료기관 이름에 전문과목 &lsquo;안과&rsquo;를 표시한 의원입니다. 병원급은 상급종합병원, 종합병원, 병원 가운데 안과 진료과목이 등록된 곳입니다.</p>
      <SourceNote />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset', name: '시도별 안과 의료기관 수',
        description: '건강보험심사평가원 병원정보서비스에서 안과 진료과목이 등록된 의료기관을 시도별로 집계한 표',
        url: `${SITE_URL}/eye`, dateModified: FETCHED_AT, inLanguage: 'ko',
        isBasedOn: 'https://www.data.go.kr/data/15001698/openapi.do', license: 'https://www.kogl.or.kr/info/licenseType1.do',
        spatialCoverage: '대한민국',
      }} />
    </>
  );
}
