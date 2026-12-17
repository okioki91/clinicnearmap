import type { Metadata } from 'next';
import Link from 'next/link';
import { Crumbs } from '../../components/ui';
import { dept, josa } from '../../lib/dept';
import { DISEASE_DEPTS, diseaseAsOf, diseaseIndexPath, diseasePath, diseasesOf, hasDiseases } from '../../lib/disease';

const keys = () => DISEASE_DEPTS.filter(hasDiseases);

export const metadata: Metadata = {
  title: '질병으로 병원 찾기 (백내장, 녹내장, 척추질환 등)',
  description: '건강보험심사평가원이 공개한 의원별 다빈도 질병 5개로 안과와 정형외과 의원을 찾습니다. 질병을 고르면 시군구별 의원 목록과 주소, 전화, 진료시간을 볼 수 있습니다. 순위나 추천이 아닙니다.',
  alternates: { canonical: '/disease' },
};

export default function Page() {
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '질병으로 찾기', href: '/disease' }]} />
      <h1>질병으로 병원 찾기</h1>
      <p className="lead">
        건강보험심사평가원은 의원마다 최근 1년 동안 많이 진료한 질병 5개를 공개합니다. 이 자료로 질병을 고르면 그 질병이 5개 안에 들어간 의원을 지역별로 볼 수 있습니다.
        {' '}지금은 {keys().map((k) => dept(k).cfg.name).map((n, i, a) => (i < a.length - 1 ? `${n}${josa(n, '과', '와')} ` : n)).join('')}만 됩니다. 치과의원과 한의원은 심평원이 이 자료를 공개하지 않습니다.
      </p>
      <p className="muted">질병 5개는 가나다순으로만 공개되어 몇 번째로 많은지나 진료를 잘하는지는 알 수 없습니다. 목록에 없는 의원도 그 질병을 진료할 수 있습니다. 순위나 추천이 아닙니다.</p>
      {keys().map((k) => {
        const c = dept(k).cfg;
        return (
          <section key={k}>
            <h2><Link href={diseaseIndexPath(k)}>{c.name}</Link> <span className="muted">({diseaseAsOf(k)} 기준)</span></h2>
            <ul className="grid">
              {diseasesOf(k).map((d) => <li key={d.slug}><Link href={diseasePath(k, d)}>{d.name} <span>{d.clinics.length.toLocaleString()}곳</span></Link></li>)}
            </ul>
          </section>
        );
      })}
    </>
  );
}
