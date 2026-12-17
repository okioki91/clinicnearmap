import type { Metadata } from 'next';
import Link from 'next/link';
import { Crumbs } from '../../components/ui';
import { DEPT_KEYS, dept } from '../../lib/dept';
import { diseaseIndexPath, hasDiseases } from '../../lib/disease';
import { priceGroups } from '../../lib/nonpay';

export const metadata: Metadata = {
  title: '진료과 전체',
  description: '근처 병원 찾기에서 볼 수 있는 진료과 전체 목록입니다. 진료과마다 시도·시군구별 의원 목록, 지하철역 근처, 질병으로 찾기, 비급여 가격으로 이어집니다.',
  alternates: { canonical: '/departments' },
};

export default function Page() {
  const rows = DEPT_KEYS.map((k) => { const D = dept(k); return { k, D, g: D.group(D.ALL) }; });
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '진료과', href: '/departments' }]} />
      <h1>진료과 전체</h1>
      <p className="lead">
        {rows[0].D.asOfKo()} 기준 건강보험심사평가원에 등록된 의료기관을 진료과별로 정리했습니다.
        {' '}{rows.map(({ D, g }) => `${D.cfg.main} ${g.main.length.toLocaleString()}곳`).join(', ')}입니다.
      </p>
      <ul className="grid">
        {rows.map(({ D, g }) => <li key={D.cfg.key}><Link href={`/${D.cfg.slug}`}>{D.cfg.name} <span>{g.main.length.toLocaleString()}곳</span></Link></li>)}
      </ul>
      {rows.map(({ k, D, g }) => (
        <section key={k}>
          <h2><Link href={`/${D.cfg.slug}`}>{D.cfg.name}</Link></h2>
          <p>
            {D.cfg.main} {g.main.length.toLocaleString()}곳, {D.cfg.hosp} {g.hospital.length.toLocaleString()}곳.
            {' '}<Link href={`/${D.cfg.slug}`}>지역별 목록</Link>
            {' · '}<Link href={`/${D.cfg.slug}/station`}>지하철역 근처</Link>
            {hasDiseases(k) && <>{' · '}<Link href={diseaseIndexPath(k)}>질병으로 찾기</Link></>}
            {priceGroups(k).length > 0 && <>{' · '}<Link href={`/${D.cfg.slug}/price`}>비급여 가격</Link></>}
          </p>
        </section>
      ))}
    </>
  );
}
