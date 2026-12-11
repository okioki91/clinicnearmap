import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Crumbs, JsonLd } from '../../../../components/ui';
import { SITE_URL, homeUrl } from '../../../../lib/data';
import { HIRA_NPAY_URL, NP_FETCHED_AT, NP_SOURCE, areaHref, fmtFrom, priceGroup, priceGroups, statOf, won } from '../../../../lib/nonpay';

export const dynamicParams = false;
export const generateStaticParams = () => priceGroups().map((g) => ({ item: g.key }));
type Props = { params: Promise<{ item: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = priceGroup((await params).item);
  if (!g?.stat) return {};
  return {
    title: `${g.label} 비급여 가격 (병원급 ${g.stat.n}곳)`,
    description: `${NP_FETCHED_AT} 기준 건강보험심사평가원에 공개된 병원급 의료기관 ${g.stat.n}곳의 ${g.label} 비급여 금액. 최저 ${won(g.stat.min)}, 중간값 ${won(g.stat.median)}, 최고 ${won(g.stat.max)}.`,
    alternates: { canonical: `/eye/price/${g.key}` },
  };
}

export default async function PriceItem({ params }: Props) {
  const g = priceGroup((await params).item);
  if (!g?.stat) notFound();
  const s = g.stat;
  const bySido = new Map<string, typeof g.rows>();
  for (const r of g.rows) bySido.set(r.clinic.sido, [...(bySido.get(r.clinic.sido) ?? []), r]);
  const multi = g.rows.some((r) => r.items.length > 1);
  const path = `/eye/price/${g.key}`;
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '안과', href: '/eye' }, { name: '비급여 진료비', href: '/eye/price' }, { name: g.label, href: path }]} />
      <h1>{g.label} 비급여 가격</h1>
      <p className="lead">
        {NP_FETCHED_AT} 기준 건강보험심사평가원에 {g.label} 비급여 금액을 공개한 병원급 의료기관은 {s.n}곳입니다.
        기관별 금액은 {won(s.min)}부터 {won(s.max)}까지이고, 중간값은 {won(s.median)}입니다.
      </p>
      {g.official && <p className="muted">심평원 분류명: {g.official.name} (코드 {g.official.code})</p>}
      {g.info && (
        <p>
          {g.info.desc}{' '}
          <span className="source">출처: <a href={g.info.url} rel="noopener" target="_blank">{g.info.src}</a></span>
        </p>
      )}
      <div className="notice">
        <p>병원·종합병원·상급종합병원의 신고 금액이며 동네 안과의원(의원급) 금액은 들어 있지 않습니다. 같은 항목이라도 범위와 제품에 따라 금액이 다르니 실제 비용은 해당 기관에 확인하세요.</p>
      </div>

      <h2>시도별 금액</h2>
      <div className="table-wrap">
        <table>
          <caption>{g.label} 시도별 금액 (기관별 최저 금액 기준)</caption>
          <thead><tr><th>시도</th><th>공개 기관 수</th><th>최저</th><th>중간값</th><th>최고</th></tr></thead>
          <tbody>
            {[...bySido.entries()].map(([sido, rows]) => { const t = statOf(rows)!; return (
              <tr key={sido}><td>{sido}</td><td>{t.n}곳</td><td>{won(t.min)}</td><td>{won(t.median)}</td><td>{won(t.max)}</td></tr>
            ); })}
          </tbody>
        </table>
      </div>

      <h2>기관별 금액</h2>
      <div className="table-wrap">
        <table>
          <caption>{g.label} 기관별 금액 ({s.n}곳, 시도·가나다순)</caption>
          <thead><tr><th>기관명</th><th>지역</th><th>종별</th><th>금액</th>{multi && <th>세부 항목</th>}<th>적용일</th><th>원문</th></tr></thead>
          <tbody>
            {g.rows.map((r) => (
              <tr key={r.clinic.id}>
                <td>{homeUrl(r.clinic.url) ? <a href={homeUrl(r.clinic.url)} rel="nofollow noopener" target="_blank">{r.clinic.name}</a> : r.clinic.name}</td>
                <td><Link href={areaHref(r.clinic)}>{r.clinic.sido} {r.clinic.sggu}</Link></td>
                <td>{r.clinic.type}</td>
                <td>{r.min === r.max ? won(r.min) : `${won(r.min)} ~ ${won(r.max)}`}</td>
                {multi && <td>{r.items.length > 1 ? `${r.items.length}개 제품·항목` : r.items[0].name}</td>}
                <td>{fmtFrom(r.items.map((x) => x.from).sort().at(-1)!)}</td>
                <td>{r.url ? <a href={r.url} rel="nofollow noopener" target="_blank">심평원</a> : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="source">출처: {NP_SOURCE}. 기준일 {NP_FETCHED_AT}. 최신 금액은 <a href={HIRA_NPAY_URL} rel="nofollow noopener" target="_blank">심평원 비급여 진료비 정보</a>에서 확인하세요.</p>
      <p><Link href="/eye/price">← 안과 비급여 항목 전체 보기</Link></p>

      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset',
        name: `${g.label} 비급여 가격 (병원급)`, url: `${SITE_URL}${path}`, dateModified: NP_FETCHED_AT,
        description: `건강보험심사평가원 비급여 진료비 공개 자료. 병원급 ${s.n}곳, 최저 ${won(s.min)}, 중간값 ${won(s.median)}, 최고 ${won(s.max)}.`,
        creator: { '@type': 'Organization', name: '건강보험심사평가원' }, license: 'https://www.kogl.or.kr/info/licenseType1.do',
      }} />
    </>
  );
}
