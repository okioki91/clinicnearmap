import type { Metadata } from 'next';
import Link from 'next/link';
import { DEPT_KEYS, dept } from '../lib/dept';
import { SourceNote } from '../components/ui';
import HomeSearch from '../components/HomeSearch';
import { searchDepts } from '../lib/search';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function Home() {
  const rows = DEPT_KEYS.map((k) => { const D = dept(k); return { D, g: D.group(D.ALL) }; });
  return (
    <>
      <section className="hero">
        <p className="pill">심평원 공공데이터 · {rows[0].D.asOfKo()} 기준</p>
        <h1>공공데이터로 보는<br /><span className="hl">우리 동네 병원</span></h1>
        <p className="lead">
          건강보험심사평가원 공공데이터로 진료과별 의료기관을 시도와 시군구 단위로 정리했습니다.
          {' '}{rows.map(({ D, g }) => `${D.cfg.main}은 전국 ${g.main.length.toLocaleString()}곳`).join(', ')}입니다. 추천이나 순위는 매기지 않습니다.
        </p>
        <HomeSearch depts={searchDepts()} />
        {/* 숫자가 진료과 순서대로 하나씩 주황으로 켜진다. --n 은 진료과 수, --i 는 순번 */}
        <ul className="stats" style={{ '--n': rows.length } as React.CSSProperties}>
          {rows.map(({ D, g }, i) => (
            <li key={D.cfg.key} style={{ '--i': i } as React.CSSProperties}>
              <Link href={`/${D.cfg.slug}`}>
                <div className="l">전국 {D.cfg.main}</div>
                <div className="v">{g.main.length.toLocaleString()}</div>
                <div className="s">{D.cfg.name} 찾기 →</div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="badge">찾는 방법</p>
      <h2>지역, 지하철역, 비급여 가격으로 찾기</h2>
      <p>안과는 <Link href="/eye/price">비급여 진료비</Link>와 <Link href="/eye/stats/openings">개원 통계</Link>도 볼 수 있습니다.</p>
      <p>지하철역에서 가까운 곳은 {rows.map(({ D }, i) => <span key={D.cfg.key}>{i > 0 && ', '}<Link href={`/${D.cfg.slug}/station`}>지하철역 근처 {D.cfg.name}</Link></span>)}에서 역 이름으로 찾을 수 있습니다.</p>

      <p className="badge">데이터 원칙</p>
      <h2>이 숫자를 믿어도 되는 이유</h2>
      <ul className="cards">
        <li><p className="k">출처</p><p className="t">건강보험심사평가원</p><p className="d">병원정보서비스 공공데이터를 그대로 씁니다.</p></li>
        <li><p className="k">기준일</p><p className="t">모든 페이지에 표시</p><p className="d">언제 받은 데이터인지 숨기지 않습니다.</p></li>
        <li><p className="k">이해관계</p><p className="t">유료 노출 없음</p><p className="d">순서는 가나다순, 또는 역에서 가까운 순입니다. <Link href="/policy">운영 원칙</Link></p></li>
        <li><p className="k">정정</p><p className="t">틀린 정보는 고칩니다</p><p className="d">반영한 내용은 날짜와 함께 <Link href="/correction">정정 요청</Link> 페이지에 기록합니다.</p></li>
      </ul>
      <SourceNote />
    </>
  );
}
