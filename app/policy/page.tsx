import type { Metadata } from 'next';
import Link from 'next/link';
import { FETCHED_AT, SOURCE } from '../../lib/data';
import { Crumbs } from '../../components/ui';
import SourceTable from '../../components/SourceTable';

export const metadata: Metadata = {
  title: '운영 원칙과 이해관계',
  description: '근처 병원 찾기가 어떤 기준으로 정보를 싣고, 누가 운영하며, 의료기관과 어떤 이해관계도 맺지 않는다는 점을 밝힙니다.',
  alternates: { canonical: '/policy' },
};

export default function Policy() {
  return (
    <div className="prose">
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '운영 원칙', href: '/policy' }]} />
      <h1>운영 원칙과 이해관계</h1>
      <p>근처 병원 찾기는 공공데이터를 읽기 쉽게 정리하는 사이트입니다. 어떤 의료기관도 돋보이게 하거나 깎아내리지 않기 위해 아래 원칙을 지킵니다.</p>

      <h2>누가 운영하나요</h2>
      <p>
        GEO(생성형 AI 검색 최적화) 컨설팅을 하는 <a href="https://geoaioffice.com">브랜드픽커 | GEO AI Office</a>가 만들고 운영합니다.
        공공데이터를 구조화해 검색엔진과 AI가 정확히 읽을 수 있는 페이지를 만드는 방법을 보여 주는 공개 사례이기도 합니다.
        만든 과정은 <Link href="/making">이 사이트를 만든 방법</Link>에 있습니다.
      </p>

      <h2>이해관계</h2>
      <ul>
        <li>이 사이트에 실린 의료기관으로부터 돈, 물품, 할인 등 어떤 대가도 받지 않습니다.</li>
        <li>광고, 제휴 링크, 예약 연결 수수료가 없습니다.</li>
        <li>운영자가 의료기관과 GEO 컨설팅 계약을 맺더라도, 그 기관의 표시 순서나 내용은 바뀌지 않습니다. 모든 기관은 같은 규칙으로 표시됩니다.</li>
      </ul>

      <h2>정보를 싣는 기준</h2>
      <ul>
        <li>기본 자료는 {SOURCE}입니다. 진료시간, 비급여 금액, 약국, 지하철역 같은 항목은 출처가 따로 있으며 아래 표에 모두 적었습니다. 기본 자료를 마지막으로 받은 날짜는 {FETCHED_AT}이며 매월 1일에 다시 받습니다.</li>
        <li>목록은 가나다순입니다. 추천, 순위, 평점, 후기, 시술 효과는 싣지 않습니다.</li>
        <li>비급여 금액은 심평원이 공개한 병원급 의료기관의 신고 금액을 그대로 옮깁니다. 싼 순서나 비싼 순서로 줄 세우지 않고, 금액이 진료의 질을 뜻하지 않는다고 함께 밝힙니다.</li>
        <li>운영자가 직접 확인해 넣은 값은 화면에 표시하고(진료시간의 (업)), 홈페이지 주소처럼 공공데이터를 고친 내용은 <Link href="/correction">정정 요청</Link> 페이지에 날짜와 함께 기록합니다.</li>
        <li>안과의원, 병원급, 기타로 나누는 기준과 계산 방법은 <Link href="/about">데이터 안내</Link>에 공개되어 있습니다.</li>
        <li>지도 위치는 공공데이터의 좌표를 그대로 씁니다.</li>
      </ul>
      <SourceTable />

      <h2>틀린 정보를 발견했다면</h2>
      <p>
        <Link href="/correction">정정 요청</Link> 페이지에서 알려 주세요. 원본 공공데이터가 틀린 경우에는 해당 의료기관이
        건강보험심사평가원에 변경 신고를 해야 다음 갱신 때 바로잡힙니다.
      </p>

      <h2>의료 정보에 대한 안내</h2>
      <div className="notice">
        <p>이 사이트는 진료나 의료기관 선택에 대한 조언을 하지 않습니다. 진료 시간, 진료 가능 여부 등은 방문 전에 해당 의료기관에 직접 확인해 주세요.</p>
      </div>
    </div>
  );
}
