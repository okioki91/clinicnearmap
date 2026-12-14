import Link from 'next/link';
import { DEPT_KEYS, dept } from '../lib/dept';
import { SourceNote } from '../components/ui';

export default function Home() {
  const rows = DEPT_KEYS.map((k) => { const D = dept(k); return { D, g: D.group(D.ALL) }; });
  return (
    <>
      <h1>공공데이터로 보는 우리 동네 병원</h1>
      <p className="lead">
        건강보험심사평가원 공공데이터로 진료과별 의료기관을 시도와 시군구 단위로 정리했습니다.
        {' '}{rows.map(({ D, g }) => `${D.cfg.main}은 전국 ${g.main.length.toLocaleString()}곳`).join(', ')}입니다 ({rows[0].D.asOfKo()} 기준).
      </p>
      <ul className="grid">
        {rows.map(({ D, g }) => (
          <li key={D.cfg.key}><Link href={`/${D.cfg.slug}`}>{D.cfg.name} 찾기 <span>{g.main.length.toLocaleString()}곳</span></Link></li>
        ))}
      </ul>
      <p>안과는 <Link href="/eye/price">비급여 진료비</Link>와 <Link href="/eye/stats/openings">개원 통계</Link>도 볼 수 있습니다.</p>
      <p>지하철역에서 가까운 곳은 {rows.map(({ D }, i) => <span key={D.cfg.key}>{i > 0 && ', '}<Link href={`/${D.cfg.slug}/station`}>지하철역 근처 {D.cfg.name}</Link></span>)}에서 역 이름으로 찾을 수 있습니다.</p>
      <SourceNote />
    </>
  );
}
