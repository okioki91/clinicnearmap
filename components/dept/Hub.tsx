import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DATASET_ORG, SITE_URL } from '../../lib/data';
import { dept, hasDept, type Clinic, type DeptKey, orgsOf } from '../../lib/dept';
import { Crumbs, JsonLd } from '../ui';
import { priceGroups } from '../../lib/nonpay';
import { stationPages } from '../../lib/station';
import { diseaseIndexPath, diseasesOf, hasDiseases } from '../../lib/disease';

export function hubMetadata(k: DeptKey): Metadata {
  const D = dept(k); const n = D.cfg.name;
  return {
    title: `전국 ${orgsOf(D.cfg)} 수 (시도별)`,
    description: `${D.asOfKo()} 기준 시도별 ${D.cfg.main}과 ${D.cfg.hosp} 수. 건강보험심사평가원 공공데이터.`,
    alternates: { canonical: `/${D.cfg.slug}` },
  };
}

export function Source({ k }: { k: DeptKey }) {
  const D = dept(k);
  return <p className="source">출처: {D.SOURCE}. 기준일 {D.asOfKo()}. 기준일 이후 바뀐 내용은 반영되지 않았을 수 있으니 방문 전 해당 기관에 확인하세요.</p>;
}

export default function Hub({ k }: { k: DeptKey }) {
  if (!hasDept(k)) notFound();
  const D = dept(k); const c = D.cfg;
  const bySido = new Map<string, { code: string; name: string; items: Clinic[] }>();
  for (const x of D.ALL) {
    const e = bySido.get(x.sidoCode) ?? { code: x.sidoCode, name: x.sido, items: [] };
    e.items.push(x); bySido.set(x.sidoCode, e);
  }
  const slugOf = (code: string) => D.sidos().find((s) => s.code === code)?.slug ?? code;
  const rows = [...bySido.values()].map((s) => ({ ...s, g: D.group(s.items) })).sort((a, b) => b.g.main.length - a.g.main.length);
  const total = D.group(D.ALL);
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: c.name, href: `/${c.slug}` }]} />
      <h1>전국 {orgsOf(c)} 수</h1>
      <p className="lead">
        {D.asOfKo()} 기준 전국의 {c.main}은 {total.main.length.toLocaleString()}곳이고, 가장 많은 곳은 {rows[0].name}({rows[0].g.main.length.toLocaleString()}곳)입니다.
        {' '}{c.hospCaption}은 {total.hospital.length.toLocaleString()}곳입니다.
      </p>
      <div className="table-wrap">
        <table>
          <caption>시도별 {orgsOf(c)} 수 ({c.main} 많은 순)</caption>
          <thead>
            <tr><th scope="col">시도</th><th scope="col" className="num">{c.main}</th><th scope="col" className="num">{c.hospCol}</th><th scope="col" className="num">{c.other}</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code}>
                <td><Link href={`/${c.slug}/${slugOf(r.code)}`}>{r.name}</Link></td>
                <td className="num">{r.g.main.length.toLocaleString()}</td>
                <td className="num">{r.g.hospital.length.toLocaleString()}</td>
                <td className="num">{r.g.other.length.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">{c.main}은 {c.mainDef}입니다. {c.hospCol}은 {c.hospDef}입니다.</p>
      {priceGroups(k).length > 0 && <p><Link href={`/${c.slug}/price`}>{c.name} 비급여 진료비 보기 →</Link></p>}
      {hasDiseases(k) && <p><Link href={diseaseIndexPath(k)}>질병으로 {c.name} 찾기 ({diseasesOf(k).slice(0, 3).map((d) => d.name.replace(/\s*\([^)]*\)/g, '')).join(', ')} 등) →</Link></p>}
      <p><Link href={`/${c.slug}/station`}>지하철역 근처 {c.name} 보기 ({stationPages(k).length}개 역) →</Link></p>
      <Source k={k} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset', ...DATASET_ORG, name: `시도별 ${orgsOf(c)} 수`,
        description: `${D.asOfKo()} 기준 건강보험심사평가원 병원정보서비스에 등록된 전국 ${orgsOf(c)}을 시도별로 집계한 자료입니다. ${c.main} ${total.main.length.toLocaleString()}곳과 ${c.hospCaption} ${total.hospital.length.toLocaleString()}곳을 담았습니다.`,
        url: `${SITE_URL}/${c.slug}`, dateModified: D.FETCHED_AT, inLanguage: 'ko',
        isBasedOn: 'https://www.data.go.kr/data/15001698/openapi.do', license: 'https://www.kogl.or.kr/info/licenseType1.do',
        spatialCoverage: '대한민국',
      }} />
    </>
  );
}
