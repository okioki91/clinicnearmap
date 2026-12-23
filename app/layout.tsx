import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { MAKER, SITE_NAME, SITE_URL } from '../lib/data';
import { priceGroups } from '../lib/nonpay';
import { DEPTS, DEPT_KEYS } from '../lib/dept';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} | 공공데이터로 보는 우리 동네 병원`, template: `%s | ${SITE_NAME}` },
  description: '건강보험심사평가원 공공데이터로 정리한 지역별 안과, 치과, 정형외과, 성형외과, 한의원 목록. 진료시간, 지하철역 거리, 근처 약국, 비급여 가격을 추천이나 순위 없이 등록 정보 그대로 보여 줍니다.',
  authors: [{ name: MAKER.label, url: MAKER.url }],
  creator: MAKER.label,
  publisher: MAKER.label,
  openGraph: { siteName: SITE_NAME, locale: 'ko_KR', type: 'website' },
  verification: { other: { 'naver-site-verification': 'c984de5883eee905f60aed75a410ba3b74d2d1e8' } },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        {/* 글꼴: Pretendard (SIL OFL). 쓰는 글자만 나눠 받는 동적 서브셋 */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>
        <header className="site">
          <div className="wrap">
            <Link className="brand" href="/">
              <svg aria-hidden="true" viewBox="0 0 64 64" width="34" height="34">
                <rect width="64" height="64" rx="14" fill="#FF5630" />
                <circle cx="27.5" cy="27.5" r="15.5" fill="none" stroke="#fff" strokeWidth="6" />
                <path d="M39.5 39.5L52 52" stroke="#fff" strokeWidth="7.5" strokeLinecap="round" />
                <rect x="24.25" y="18.5" width="6.5" height="18" rx="1.5" fill="#fff" />
                <rect x="18.5" y="24.25" width="18" height="6.5" rx="1.5" fill="#fff" />
              </svg>
              {SITE_NAME}
            </Link>
            <nav>
              <Link href="/departments">진료과</Link>
              <Link href="/disease">질병으로 찾기</Link>
              {priceGroups('eye').length > 0 && <Link href="/eye/price">비급여</Link>}
              <Link href="/about">데이터 안내</Link>
            </nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="site">
          <div className="wrap" style={{ padding: '20px' }}>
            <p>이 사이트는 건강보험심사평가원 공공데이터(공공누리 제1유형)를 정리한 것으로, 특정 의료기관을 추천하거나 평가하지 않습니다. 의료기관으로부터 비용을 받고 노출하는 정보는 없습니다.</p>
            <p>
              <Link href="/policy">운영 원칙과 이해관계</Link> · <Link href="/correction">정정 요청</Link> · <Link href="/making">이 사이트를 만든 방법</Link>
            </p>
            {/* 진료과 링크는 맨 위 메뉴에서 빠졌으므로 모든 페이지 아래에 글자 링크로 둔다 (검색엔진·AI가 따라오도록) */}
            <p>
              진료과: {DEPT_KEYS.map((k, i) => <span key={k}>{i > 0 && ' · '}<Link href={`/${DEPTS[k].slug}`}>{DEPTS[k].name}</Link></span>)}
              {' · '}<Link href="/eye/stats/openings">개원 통계</Link>
            </p>
          </div>
        </footer>
        {/* 모든 페이지 공통: 이 사이트와 발행처를 검색엔진·AI가 읽을 수 있게 밝힌다 */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': [
            { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME, inLanguage: 'ko', description: '건강보험심사평가원 등 공공데이터로 정리한 지역별 의료기관 정보', publisher: { '@id': MAKER.id }, creator: { '@id': MAKER.id } },
            { '@type': 'Organization', '@id': MAKER.id, name: MAKER.label, alternateName: [MAKER.name, MAKER.brand], url: MAKER.url, description: '병원 GEO(생성형 AI 검색 최적화) 마케팅 서비스. AI 검색에서 병원이 어떻게 소개되는지 진단하고 병원 정보, 콘텐츠, 홈페이지 개선을 돕는다.', knowsAbout: ['GEO', '생성형 AI 검색 최적화', '구조화 데이터', '공공데이터 활용'] },
          ],
        }) }} />
      </body>
    </html>
  );
}
