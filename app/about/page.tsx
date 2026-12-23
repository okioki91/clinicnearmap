import Link from 'next/link';
import type { Metadata } from 'next';
import { FETCHED_AT, MAKER, SOURCE } from '../../lib/data';
import { DEPTS, hasDept } from '../../lib/dept';
import SourceTable from '../../components/SourceTable';

export const metadata: Metadata = {
  title: '데이터 안내',
  description: '근처 병원 찾기가 쓰는 공공데이터의 출처와 기준일, 진료과별 분류 기준, 갱신 주기, 지하철역 거리와 다빈도 질병 같은 항목을 어떻게 계산하는지 설명합니다.',
  alternates: { canonical: '/about' },
};

export default function About() {
  return (
    <>
      <h1>데이터 안내</h1>
      <h2>출처</h2>
      <p>
        기본 자료는 <a href="https://www.data.go.kr/data/15001698/openapi.do">{SOURCE}</a>의 공개 데이터입니다.
        진료시간, 비급여 금액, 약국, 지하철역 같은 항목은 아래 표처럼 출처가 따로 있습니다. 공공데이터는 공공누리 제1유형(출처표시) 조건으로 이용합니다.
        기본 자료를 마지막으로 받은 날짜는 {FETCHED_AT}이며, 매월 1일에 다시 받아 갱신합니다.
      </p>
      <SourceTable />
      <h2>분류 기준</h2>
      <h3>안과</h3>
      <ul>
        <li><strong>안과의원</strong>: 의원 가운데 기관 이름에 전문과목 &lsquo;안과&rsquo;를 표시한 곳</li>
        <li><strong>병원급(안과 진료)</strong>: 상급종합병원, 종합병원, 병원 가운데 안과 진료과목이 등록된 곳</li>
        <li><strong>기타</strong>: 이름에 안과를 표시하지 않았지만 진료과목 목록에 안과가 있는 의원, 보건지소, 요양병원 등</li>
      </ul>
      <h3>치과</h3>
      <ul>
        <li><strong>치과의원</strong>: 의료법상 종별이 치과의원인 곳</li>
        <li><strong>치과병원·병원급</strong>: 치과병원, 그리고 상급종합병원·종합병원·병원 가운데 치과 진료과목이 등록된 곳</li>
        <li><strong>기타</strong>: 보건소, 요양병원, 의원 등 치과 진료과목이 등록된 그 밖의 기관</li>
      </ul>
      {(['ortho', 'plastic', 'korean', 'internal', 'peds', 'ent', 'derm'] as const).filter(hasDept).map((k) => { const c = DEPTS[k]; return (
        <div key={k}>
          <h3>{c.name}</h3>
          <ul>
            <li><strong>{c.main}</strong>: {c.mainDef}</li>
            <li><strong>{c.hospCol}</strong>: {c.hospDef}</li>
            {k !== 'korean' && <li><strong>기타</strong>: 이름에 {c.name}를 표시하지 않았지만 진료과목 목록에 {c.name}가 있는 의원, 요양병원 등</li>}
          </ul>
        </div>
      ); })}
      <h2>진료시간</h2>
      <p>
        진료시간은 먼저 심평원 의료기관별상세정보서비스에 기관이 등록한 값을 씁니다. 심평원 값이 없는 기관은{' '}
        <a href="https://www.data.go.kr/data/15000736/openapi.do">국립중앙의료원 전국 병·의원 찾기 서비스</a>의 값으로 채우고, 목록에 (중)으로 표시합니다.
        두 자료는 기관 코드가 달라 좌표가 가깝고(같은 이름은 150m, 한쪽 이름이 다른 쪽에 들어 있으면 50m 안) 이름이 맞는 경우에만 같은 기관으로 봅니다. 전화번호만 같은 경우는 다른 기관일 수 있어 짝짓지 않습니다.
      </p>
      <p>
        두 자료가 모두 있는 안과·치과 3,348곳을 비교해 보면 토요일 진료 여부는 95%, 일요일 진료 여부는 98%, 평일 19시 이후 진료 여부는 85%가 같았고, 월요일 시간이 30분 안으로 같은 곳은 81%였습니다(2026년 12월 17일 확인).
        그래서 (중) 표시 시간은 특히 끝나는 시간이 실제와 다를 수 있습니다. 방문 전에 전화로 확인하세요.
      </p>
      <h2>지하철역 근처 페이지</h2>
      <p>
        역 위치는 <a href="https://www.data.go.kr/data/15013205/standard.do">전국도시철도역사정보표준데이터</a>(국가철도공단, 2026년 6월 30일 기준)를 씁니다.
        노선마다 따로 적힌 같은 역은 하나로 묶었고, 역 좌표와 의료기관 주소 좌표 사이의 직선거리를 계산해 500m 안의 기관을 가까운 순서로 보여 줍니다.
        가까운 순서는 거리일 뿐 순위나 추천이 아니며, 실제 걷는 거리는 출구와 길에 따라 더 깁니다. 기준일 뒤에 새로 생긴 역은 아직 없을 수 있습니다.
      </p>
      <h2>만든 곳</h2>
      <p>
        데이터 정리와 사이트 설계는 <a href={MAKER.url}>{MAKER.label}</a>가 했습니다. 어떤 자료를 어떻게 모으고 페이지로 만들었는지는{' '}
        <Link href="/making">이 사이트를 만든 방법</Link>에 적어 두었습니다.
      </p>
      <h2>하지 않는 것</h2>
      <div className="notice">
        <p>이 사이트는 의료기관을 추천하거나 순위를 매기지 않습니다. 목록은 가나다순이며, 후기, 평점, 시술 효과는 싣지 않습니다. 비급여 금액은 심평원이 공개한 병원급 신고 금액만 옮기며, 금액 순으로 줄 세우지 않습니다.</p>
        <p>의료기관으로부터 비용을 받고 노출하거나 예약을 연결하지 않습니다.</p>
        <p>정보가 다르거나 바뀌었다면 <Link href="/correction">정정 요청</Link>으로 알려 주세요. 운영 방식은 <Link href="/policy">운영 원칙과 이해관계</Link>에 있습니다.</p>
      </div>
    </>
  );
}
