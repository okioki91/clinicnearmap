import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Crumbs, JsonLd } from '../../../components/ui';
import { SITE_URL } from '../../../lib/data';
import { HIRA_NPAY_URL, NP_FETCHED_AT, NP_SOURCE, NP_TARGETS, priceGroups, won } from '../../../lib/nonpay';

export const metadata: Metadata = {
  title: '안과 비급여 진료비 (라식·라섹·다초점 인공수정체·드림렌즈)',
  description: '건강보험심사평가원 비급여 진료비 공개 자료로 정리한 병원급 의료기관의 안과 비급여 항목 가격. 항목별 최저·중간·최고 금액과 기관별 금액.',
  alternates: { canonical: '/eye/price' },
};

export default function PriceHub() {
  const groups = priceGroups();
  if (!groups.length) notFound(); // 데이터를 처음 받기 전에는 페이지를 열지 않는다
  const lasik = groups.find((g) => g.key === 'lasik');
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '안과', href: '/eye' }, { name: '비급여 진료비', href: '/eye/price' }]} />
      <h1>안과 비급여 진료비</h1>
      <p className="lead">
        {NP_FETCHED_AT} 기준 건강보험심사평가원에 안과 비급여 가격을 공개한 병원급 의료기관의 금액을 항목별로 모았습니다.
        {lasik?.stat ? ` 예를 들어 라식은 ${lasik.stat.n}곳이 공개했고, 기관별 금액의 중간값은 ${won(lasik.stat.median)}입니다.` : ''}
      </p>
      <div className="notice">
        <p>이 자료는 병원·종합병원·상급종합병원이 신고한 금액입니다. 동네 안과의원(의원급)의 가격은 이 공개 자료에 들어 있지 않습니다.</p>
        <p>같은 항목이라도 검사 범위, 장비, 제품, 양안·편안 여부에 따라 금액이 다를 수 있습니다. 실제 비용은 해당 기관에 확인하세요. 금액이 낮거나 높다는 것이 진료의 질을 뜻하지는 않습니다.</p>
      </div>

      <h2>항목별 금액 요약</h2>
      <div className="table-wrap">
        <table>
          <caption>안과 비급여 항목별 금액 (기관별 최저 금액 기준 중간값)</caption>
          <thead><tr><th>항목</th><th>공개 기관 수</th><th>최저</th><th>중간값</th><th>최고</th></tr></thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.key}>
                <td><Link href={`/eye/price/${g.key}`}>{g.label}</Link></td>
                <td>{g.stat!.n}곳</td>
                <td>{won(g.stat!.min)}</td>
                <td>{won(g.stat!.median)}</td>
                <td>{won(g.stat!.max)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>자료와 기준</h2>
      <ul>
        <li>출처: {NP_SOURCE} (공공데이터포털 오픈API). 안과 진료과목이 등록된 병원급 {NP_TARGETS}곳을 조회했습니다.</li>
        <li>중간값은 기관마다 해당 항목의 가장 낮은 금액 하나를 골라 계산했습니다. 제품이 여러 개인 기관이 통계를 끌고 가지 않게 하기 위해서입니다.</li>
        <li>매월 1일 다시 받습니다. 최신 금액과 의원급 금액은 <a href={HIRA_NPAY_URL} rel="nofollow noopener" target="_blank">심평원 비급여 진료비 정보</a>에서 확인할 수 있습니다.</li>
      </ul>

      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset',
        name: '안과 비급여 진료비 (병원급)', url: `${SITE_URL}/eye/price`, dateModified: NP_FETCHED_AT,
        creator: { '@type': 'Organization', name: '건강보험심사평가원' }, license: 'https://www.kogl.or.kr/info/licenseType1.do',
        variableMeasured: groups.map((g) => g.label),
      }} />
    </>
  );
}
