import type { Metadata } from 'next';
import Link from 'next/link';
import { MAKER, SITE_NAME, SITE_URL } from '../../lib/data';
import { DEPT_KEYS, dept } from '../../lib/dept';
import { clinicSlugs } from '../../lib/clinic';
import { Crumbs, JsonLd } from '../../components/ui';

export const metadata: Metadata = {
  title: '이 사이트를 만든 방법',
  description: `${SITE_NAME}가 어떤 공공데이터를 어떻게 모으고, 검색엔진과 AI가 정확히 읽을 수 있는 페이지로 만들었는지 설명합니다. 만든 곳: ${MAKER.label}.`,
  alternates: { canonical: '/making' },
};

const SOURCES: { name: string; org: string; use: string; cycle: string; url?: string }[] = [
  { name: '병원정보서비스', org: '건강보험심사평가원', use: '기관 이름, 종별, 주소, 전화, 개설일, 의사 수, 좌표', cycle: '매주', url: 'https://www.data.go.kr/data/15001698/openapi.do' },
  { name: '의료기관별상세정보서비스', org: '건강보험심사평가원', use: '진료시간, 교통, 주차, 전문의 수, 시설, 장비, 전문병원 지정', cycle: '매일 나눠서', url: 'https://www.data.go.kr/data/15001699/openapi.do' },
  { name: '비급여진료비정보조회서비스', org: '건강보험심사평가원', use: '병원급 기관이 공개한 비급여 항목별 금액', cycle: '매월' },
  { name: '병원평가정보서비스', org: '건강보험심사평가원', use: '평가항목별 등급', cycle: '매주', url: 'https://www.data.go.kr/data/15094093/openapi.do' },
  { name: '병원진료정보조회서비스', org: '건강보험심사평가원', use: '의원이 많이 진료한 질병 5개', cycle: '매일 나눠서', url: 'https://www.data.go.kr/data/3039508/openapi.do' },
  { name: '전국 약국 정보 조회 서비스', org: '국립중앙의료원', use: '기관 300m 안 약국의 이름, 주소, 전화, 운영시간', cycle: '매주' },
];

export default function Making() {
  const counts = DEPT_KEYS.map((k) => { const D = dept(k); return { name: D.cfg.name, clinics: clinicSlugs(k).length, regions: D.sgguPages().length }; });
  const totalClinics = counts.reduce((a, c) => a + c.clinics, 0);
  const totalRegions = counts.reduce((a, c) => a + c.regions, 0);
  const url = `${SITE_URL}/making`;
  return (
    <div className="prose">
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '이 사이트를 만든 방법', href: '/making' }]} />
      <h1>이 사이트를 만든 방법</h1>
      <p className="lead">
        {SITE_NAME}는 공공기관이 공개한 의료기관 데이터 {SOURCES.length}종을 모아, 기관 상세 페이지 {totalClinics.toLocaleString('ko-KR')}개와
        지역 페이지 {totalRegions.toLocaleString('ko-KR')}개로 정리한 사이트입니다. <a href={MAKER.url}>{MAKER.label}</a>가 만들고 운영합니다.
      </p>
      <div className="table-wrap">
        <table>
          <caption>진료과별 페이지 수</caption>
          <thead><tr><th scope="col">진료과</th><th scope="col">기관 상세 페이지</th><th scope="col">시군구 페이지</th></tr></thead>
          <tbody>{counts.map((c) => <tr key={c.name}><td>{c.name}</td><td>{c.clinics.toLocaleString('ko-KR')}개</td><td>{c.regions.toLocaleString('ko-KR')}개</td></tr>)}</tbody>
        </table>
      </div>

      <h2>어떤 데이터를 쓰나요</h2>
      <p>모두 공공데이터포털(data.go.kr)에서 누구나 신청해 쓸 수 있는 공개 자료입니다. 사람이 손으로 고친 값은 <Link href="/correction">정정 요청</Link>의 반영 기록에 따로 남깁니다.</p>
      <div className="table-wrap">
        <table>
          <caption>사용하는 공공데이터</caption>
          <thead><tr><th scope="col">데이터</th><th scope="col">제공 기관</th><th scope="col">가져오는 내용</th><th scope="col">갱신</th></tr></thead>
          <tbody>
            {SOURCES.map((s) => <tr key={s.name}><td>{s.url ? <a href={s.url} target="_blank" rel="noopener">{s.name}</a> : s.name}</td><td>{s.org}</td><td>{s.use}</td><td>{s.cycle}</td></tr>)}
          </tbody>
        </table>
      </div>

      <h2>어떻게 만들었나요</h2>
      <ol>
        <li><strong>자동 수집.</strong> 정해진 시각에 공공데이터를 다시 받아 옵니다. 받은 날짜는 페이지마다 적습니다.</li>
        <li><strong>분류.</strong> 공개된 기준으로만 나눕니다. 예를 들어 안과의원은 &lsquo;의원 가운데 이름에 안과를 표시한 곳&rsquo;입니다. 기준은 <Link href="/about">데이터 안내</Link>에 있습니다.</li>
        <li><strong>페이지 생성.</strong> 요약 문장, 표, 자주 묻는 질문을 모두 데이터에서 자동으로 만듭니다. 사람이 쓴 소개글이나 홍보 문구는 없습니다.</li>
        <li><strong>변경 기록.</strong> 이름, 주소, 전화, 의사 수, 진료시간이 바뀌면 날짜와 함께 그 기관 페이지에 남깁니다.</li>
      </ol>

      <h2>검색엔진과 AI가 정확히 읽도록 한 것</h2>
      <p>AI 검색은 출처가 분명하고 숫자가 확인되는 문장을 인용합니다. 그래서 페이지를 다음 원칙으로 설계했습니다.</p>
      <ul>
        <li><strong>첫 문단에 답을 둡니다.</strong> &ldquo;어디에 있는 어떤 기관이고, 언제 문을 열었고, 의사는 몇 명인지&rdquo;를 한 문단으로 씁니다.</li>
        <li><strong>숫자마다 기준일과 출처를 붙입니다.</strong> 어느 기관의 어떤 자료를 언제 받았는지 페이지 아래 표에 적습니다.</li>
        <li><strong>표에는 제목을 답니다.</strong> 표만 따로 읽혀도 무엇에 대한 표인지 알 수 있게 합니다.</li>
        <li><strong>구조화 데이터(schema.org)를 넣습니다.</strong> 의료기관, 진료시간, 자주 묻는 질문, 데이터셋 정보를 기계가 읽는 형식으로도 제공합니다.</li>
        <li><strong>없는 정보는 없다고 씁니다.</strong> 진료시간을 등록하지 않은 기관은 비워 두지 않고 &ldquo;등록하지 않았습니다&rdquo;라고 적습니다.</li>
        <li><strong>추천과 순위를 만들지 않습니다.</strong> 목록은 가나다순 또는 거리순이고, 공식 등급은 좋은 것만 고르지 않고 그대로 옮깁니다.</li>
      </ul>

      <h2>만든 곳</h2>
      <p>
        <a href={MAKER.url}>{MAKER.label}</a>는 마케팅 파트너 브랜드픽커가 운영하는 병원 GEO(생성형 AI 검색 최적화) 마케팅 서비스입니다.
        챗GPT, 네이버 AI 브리핑, 구글 AI 개요 같은 AI 검색에서 병원이 어떻게 소개되는지 진단하고, 병원 정보와 콘텐츠, 워드프레스 홈페이지를 고치는 일을 돕습니다.
      </p>
      <ul>
        <li><strong>진단.</strong> 환자가 실제로 물을 만한 질문을 여러 AI에 물어 답변을 기록하고, 병원 정보가 AI에 읽힐 준비가 되어 있는지 항목별로 점검합니다. 무료 빠른 진단과 유료 정밀 진단이 있습니다.</li>
        <li><strong>리포트.</strong> 판정 근거와 할 일을 항목별로 적어 전달합니다.</li>
        <li><strong>개선과 재측정.</strong> 로드맵에 따라 고친 뒤 같은 질문으로 다시 측정해 달라진 점을 확인합니다.</li>
      </ul>
      <p>
        AI 노출을 약속하지 않고, 확인된 결과만 보고하는 것을 원칙으로 합니다. 자세한 내용은 <a href={`${MAKER.url}/about/`}>GEO AI Office 소개</a>에서 볼 수 있습니다.
        이 사이트는 같은 원칙으로, 공공데이터를 구조화해 검색엔진과 AI가 정확히 읽을 수 있는 페이지를 만드는 방법을 보여 주는 공개 사례입니다.
      </p>
      <p>
        이 사이트에 실린 의료기관으로부터는 어떤 대가도 받지 않으며, 컨설팅 계약 여부가 표시 순서나 내용에 영향을 주지 않습니다.
        자세한 내용은 <Link href="/policy">운영 원칙과 이해관계</Link>에 있습니다.
      </p>

      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'AboutPage', '@id': url, url, name: '이 사이트를 만든 방법', inLanguage: 'ko',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#website` },
        author: { '@id': MAKER.id }, publisher: { '@id': MAKER.id },
      }} />
    </div>
  );
}
