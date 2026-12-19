import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DATASET_ORG, SITE_URL } from '../../lib/data';
import { dept, type DeptKey, orgsOf } from '../../lib/dept';
import { ClinicTable, Crumbs, JsonLd } from '../ui';
import { Source } from './Hub';
import { priceSido, priceSidoPath } from '../../lib/nonpay';
import { diseaseIndexPath, sidoDiseasePath, sidoDiseasesIn } from '../../lib/disease';

export const sidoParams = (k: DeptKey) => dept(k).sidos().map((s) => ({ sido: s.slug }));

export function sidoMetadata(k: DeptKey, slug: string): Metadata {
  const D = dept(k); const s = D.sidoBySlug(slug);
  if (!s) return {};
  const g = D.group(s.items);
  return {
    title: `${s.name} ${orgsOf(D.cfg)} 수와 목록 (${D.cfg.main} ${g.main.length}곳)`,
    description: `${D.asOfKo()} 기준 ${s.name} 시군구별 ${D.cfg.main} 수와 목록. 건강보험심사평가원 공공데이터.`,
    alternates: { canonical: D.sidoPath(s) },
  };
}

export default function SidoPage({ k, slug }: { k: DeptKey; slug: string }) {
  const D = dept(k); const c = D.cfg;
  const s = D.sidoBySlug(slug);
  if (!s) notFound();
  const all = D.group(s.items);
  const rows = s.sggus.map((x) => ({ ...x, g: D.group(x.items) }));
  const ranked = [...rows].sort((a, b) => b.g.main.length - a.g.main.length);
  const single = s.sggus.length === 1;
  const small = rows.filter((x) => !x.hasPage);
  const smallList = small.flatMap((x) => [...x.g.main, ...x.g.hospital]);
  const url = `${SITE_URL}${D.sidoPath(s)}`;
  const ps = priceSido(k, s.slug);
  const dz = sidoDiseasesIn(k, s.slug);
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: c.name, href: `/${c.slug}` }, { name: s.name, href: D.sidoPath(s) }]} />
      <h1>{s.name} {orgsOf(c)}</h1>
      <p className="lead">
        {D.asOfKo()} 기준 {s.name}의 {c.main}은 {all.main.length.toLocaleString()}곳이고, {c.hospCaption}은 {all.hospital.length}곳입니다.
        {!single && ` ${c.main}이 가장 많은 곳은 ${ranked[0].name}(${ranked[0].g.main.length}곳)입니다.`}
      </p>

      {single ? (
        <>
          <h2>{s.name} {c.main}</h2>
          <ClinicTable k={k} list={all.main} caption={`${s.name} ${c.main}`} />
          <h2>{s.name} {c.hosp}</h2>
          <ClinicTable k={k} list={all.hospital} caption={`${s.name} ${c.hospCaption}`} showType />
        </>
      ) : (
        <>
          <ul className="grid">
            {rows.filter((x) => x.hasPage).map((x) => (
              <li key={x.slug}><Link href={D.sgguPath(s, x)}>{x.name} {c.name} <span>{x.g.main.length}곳</span></Link></li>
            ))}
          </ul>
          <h2>시군구별 {orgsOf(c)} 수</h2>
          <div className="table-wrap">
            <table>
              <caption>{s.name} 시군구별 {orgsOf(c)} 수 ({c.main} 많은 순)</caption>
              <thead><tr><th scope="col">시군구</th><th scope="col" className="num">{c.main}</th><th scope="col" className="num">{c.hospCol}</th><th scope="col" className="num">기타</th></tr></thead>
              <tbody>
                {ranked.map((x) => (
                  <tr key={x.code}>
                    <td>{x.hasPage ? <Link href={D.sgguPath(s, x)}>{x.name}</Link> : x.name}</td>
                    <td className="num">{x.g.main.length}</td>
                    <td className="num">{x.g.hospital.length}</td>
                    <td className="num">{x.g.other.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {smallList.length > 0 && (
            <>
              <h2>{c.main}이 3곳 미만인 지역의 {c.name}</h2>
              <p className="muted">{small.map((x) => x.name).join(', ')}은 따로 페이지를 두지 않고 여기에 모았습니다.</p>
              <ClinicTable k={k} list={smallList} caption={`${s.name} 소규모 지역 ${orgsOf(c)}`} showType showSggu />
            </>
          )}
        </>
      )}

      {(ps || dz.length > 0) && (
        <>
          <h2>{s.name} {c.name} 비용과 질병으로 찾기</h2>
          {ps && <p><Link href={priceSidoPath(k, s.slug)}>{s.name} {c.name} 비급여 진료비 ({c.hosp} {ps.hospitals}곳 공개) →</Link> <span className="muted">{c.main}(의원급) 금액은 공개 자료에 없습니다.</span></p>}
          {dz.length > 0 && (
            <>
              <p className="muted">심평원이 공개한 의원별 다빈도 질병 5개에 그 질병이 들어간 {c.main} 수입니다. 순위나 추천이 아닙니다. <Link href={diseaseIndexPath(k)}>질병으로 찾기 안내</Link></p>
              <ul className="grid">
                {dz.map(({ d, x }) => <li key={d.slug}><Link href={sidoDiseasePath(k, d, s)} prefetch={false}>{d.name} <span>{x.clinics.length}곳</span></Link></li>)}
              </ul>
            </>
          )}
        </>
      )}

      <Source k={k} />
      <h2>다른 시도 {c.name}</h2>
      <ul className="grid">
        {D.sidos().filter((o) => o.slug !== s.slug).map((o) => <li key={o.slug}><Link href={D.sidoPath(o)}>{o.name}</Link></li>)}
      </ul>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset', ...DATASET_ORG, name: `${s.name} 시군구별 ${orgsOf(c)} 수`,
        description: `${D.asOfKo()} 기준 건강보험심사평가원 병원정보서비스에 등록된 ${s.name}의 ${orgsOf(c)}을 시군구별로 집계한 자료입니다. ${c.main} ${all.main.length.toLocaleString()}곳과 ${c.hospCaption} ${all.hospital.length}곳을 담았습니다.`,
        url, dateModified: D.FETCHED_AT, inLanguage: 'ko', spatialCoverage: s.name,
        isBasedOn: 'https://www.data.go.kr/data/15001698/openapi.do', license: 'https://www.kogl.or.kr/info/licenseType1.do',
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: c.name, item: `${SITE_URL}/${c.slug}` },
          { '@type': 'ListItem', position: 2, name: s.name, item: url },
        ],
      }} />
    </>
  );
}
