import Link from 'next/link';
import { ALL, asOfKo, group } from '../lib/data';
import { SourceNote } from '../components/ui';

export default function Home() {
  const g = group(ALL);
  return (
    <>
      <h1>공공데이터로 보는 우리 동네 안과</h1>
      <p className="lead">
        {asOfKo()} 기준 건강보험심사평가원에 안과 진료과목이 등록된 의료기관은 전국 {ALL.length.toLocaleString()}곳이고,
        이 중 이름에 &lsquo;안과&rsquo;를 단 안과의원은 {g.eye.length.toLocaleString()}곳입니다.
      </p>
      <p>지역별 목록은 <Link href="/eye">안과 찾기</Link>에서, 개원 추이는 <Link href="/eye/stats/openings">통계</Link>에서 볼 수 있습니다. 지금은 서울 25개 구의 목록을 먼저 제공합니다.</p>
      <SourceNote />
    </>
  );
}
