import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { SITE_NAME, SITE_URL } from '../lib/data';
import { priceGroups } from '../lib/nonpay';
import { hasDept } from '../lib/dept';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} | 공공데이터로 보는 우리 동네 병원`, template: `%s | ${SITE_NAME}` },
  description: '건강보험심사평가원 공공데이터로 정리한 지역별 안과·치과 의료기관 목록과 통계. 추천이나 순위 없이 등록 정보만 보여 줍니다.',
  openGraph: { siteName: SITE_NAME, locale: 'ko_KR', type: 'website' },
  verification: { other: { 'naver-site-verification': 'c984de5883eee905f60aed75a410ba3b74d2d1e8' } },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="site">
          <div className="wrap">
            <Link className="brand" href="/">{SITE_NAME}</Link>
            <nav>
              <Link href="/eye">안과</Link>
              {hasDept('dental') && <Link href="/dental">치과</Link>}
              {priceGroups('eye').length > 0 && <Link href="/eye/price">비급여</Link>}
              <Link href="/eye/stats/openings">통계</Link>
              <Link href="/about">데이터 안내</Link>
            </nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="site">
          <div className="wrap" style={{ padding: '20px' }}>
            <p>이 사이트는 건강보험심사평가원 공공데이터(공공누리 제1유형)를 정리한 것으로, 특정 의료기관을 추천하거나 평가하지 않습니다. 의료기관으로부터 비용을 받고 노출하는 정보는 없습니다.</p>
            <p>
              <Link href="/policy">운영 원칙과 이해관계</Link> · <Link href="/correction">정정 요청</Link> · 만든 곳: <a href="https://geoaioffice.com">브랜드픽커 | GEO AI Office</a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
