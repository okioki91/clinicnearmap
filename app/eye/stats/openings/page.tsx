import type { Metadata } from 'next';
import Link from 'next/link';
import { ALL, FETCHED_AT, MAKER, SITE_URL, SEOUL_CODE, asOfKo, isEyeClinic, year } from '../../../../lib/data';
import { Crumbs, JsonLd, SourceNote } from '../../../../components/ui';

export const metadata: Metadata = {
  title: '연도별 안과의원 개설 수 (전국·서울)',
  description: `현재 운영 중인 안과의원의 개설 연도별 수. ${asOfKo()} 기준 건강보험심사평가원 공공데이터.`,
  alternates: { canonical: '/eye/stats/openings' },
};

export default function Openings() {
  const eye = ALL.filter(isEyeClinic);
  const last = Number(FETCHED_AT.slice(0, 4));
  const first = last - 14;
  const years = Array.from({ length: last - first + 1 }, (_, i) => last - i);
  const count = (list: typeof eye, y: number) => list.filter((c) => year(c.opened) === y).length;
  const seoulEye = eye.filter((c) => c.sidoCode === SEOUL_CODE);
  const rows = years.map((y) => ({ y, all: count(eye, y), seoul: count(seoulEye, y) }));
  const prev = rows.find((r) => r.y === last - 1)!;
  const max = Math.max(...rows.map((r) => r.all));
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '안과', href: '/eye' }, { name: '개설 연도별 통계', href: '/eye/stats/openings' }]} />
      <h1>연도별 안과의원 개설 수</h1>
      <p className="lead">
        {asOfKo()} 기준 현재 운영 중인 안과의원 가운데 {last - 1}년에 문을 연 곳은 전국 {prev.all}곳, 서울 {prev.seoul}곳입니다.{' '}
        {last}년 수치는 {asOfKo()}까지의 집계입니다.
      </p>
      <div className="table-wrap">
        <table>
          <caption>개설 연도별 안과의원 수 (최근 15년, 현재 운영 중인 기관 기준)</caption>
          <thead><tr><th scope="col">개설 연도</th><th scope="col" className="num">전국</th><th scope="col" className="num">서울</th><th scope="col">전국 규모</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.y}>
                <td>{r.y}년{r.y === last ? ' (진행 중)' : ''}</td>
                <td className="num">{r.all}</td>
                <td className="num">{r.seoul}</td>
                <td aria-hidden="true"><span style={{ display: 'inline-block', height: 10, width: `${(r.all / max) * 100}%`, maxWidth: 240, background: '#1f5fbf', borderRadius: 2 }} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">지금 운영 중인 기관의 개설일을 센 수치라서, 그사이 폐업하거나 이전한 기관은 빠져 있습니다. 이전 개설한 기관은 새 개설일로 잡힐 수 있습니다.</p>
      <SourceNote />
      <p className="muted">데이터 정리·사이트 설계: <a href={MAKER.url}>{MAKER.label}</a> · <Link href="/making">만든 방법</Link></p>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset', name: '연도별 안과의원 개설 수 (전국·서울)',
        publisher: { '@type': 'Organization', '@id': MAKER.id, name: MAKER.name, url: MAKER.url },
        description: `건강보험심사평가원 병원정보서비스의 개설일을 기준으로, 현재 운영 중인 안과의원이 ${first}년부터 ${last}년까지 해마다 몇 곳 문을 열었는지 전국과 서울로 나눠 집계한 자료입니다.`,
        url: `${SITE_URL}/eye/stats/openings`, dateModified: FETCHED_AT, inLanguage: 'ko',
        temporalCoverage: `${first}/${last}`, spatialCoverage: '대한민국',
        isBasedOn: 'https://www.data.go.kr/data/15001698/openapi.do', license: 'https://www.kogl.or.kr/info/licenseType1.do',
      }} />
    </>
  );
}
