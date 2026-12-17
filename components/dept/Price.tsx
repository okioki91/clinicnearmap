import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Crumbs, JsonLd } from '../ui';
import { DATASET_ORG, SITE_URL, homeUrl } from '../../lib/data';
import { dept, type DeptKey } from '../../lib/dept';
import { HIRA_NPAY_URL, areaHref, fmtFrom, npMeta, priceGroup, priceGroups, statOf, won } from '../../lib/nonpay';

/** 진료과별 비급여 안내 문구 */
const TEXT: Record<DeptKey, { scope: string; clinic: string; vary: string; example: string; titleItems: string }> = {
  eye: { scope: '병원·종합병원·상급종합병원', clinic: '동네 안과의원(의원급)', vary: '검사 범위, 장비, 제품, 양안·편안 여부', example: 'lasik', titleItems: '라식·라섹·다초점 인공수정체·드림렌즈' },
  dental: { scope: '치과병원과 병원·종합병원', clinic: '동네 치과의원(의원급)', vary: '재료, 치아 위치, 시술 범위', example: 'implant', titleItems: '임플란트·크라운·레진·스케일링' },
  ortho: { scope: '병원·종합병원·상급종합병원', clinic: '동네 정형외과의원(의원급)', vary: '치료 부위, 시간, 횟수, 장비', example: 'manual-therapy', titleItems: '도수치료·체외충격파·증식치료' },
  plastic: { scope: '병원·종합병원·상급종합병원', clinic: '동네 성형외과의원(의원급)', vary: '시술 부위와 범위, 재료', example: '', titleItems: '병원급 공개 항목' },
  internal: { scope: '병원급 의료기관', clinic: '동네 내과(의원급)', vary: '검사와 처치 범위', example: '', titleItems: '내과' },
  peds: { scope: '병원급 의료기관', clinic: '동네 소아청소년과(의원급)', vary: '검사와 처치 범위', example: '', titleItems: '소아청소년과' },
  ent: { scope: '병원급 의료기관', clinic: '동네 이비인후과(의원급)', vary: '검사와 처치 범위', example: '', titleItems: '이비인후과' },
  derm: { scope: '병원급 의료기관', clinic: '동네 피부과(의원급)', vary: '검사와 처치 범위', example: '', titleItems: '피부과' },
  korean: { scope: '한방병원', clinic: '동네 한의원(의원급)', vary: '부위, 횟수, 약재', example: 'chuna', titleItems: '추나요법·약침' },
};
const base = (k: DeptKey) => `/${dept(k).cfg.slug}/price`;

export function priceHubMetadata(k: DeptKey): Metadata {
  const n = dept(k).cfg.name;
  return {
    title: `${n} 비급여 진료비 (${TEXT[k].titleItems})`,
    description: `건강보험심사평가원 비급여 진료비 공개 자료로 정리한 ${TEXT[k].scope}의 ${n} 비급여 항목 가격. 항목별 최저·중간·최고 금액과 기관별 금액.`,
    alternates: { canonical: base(k) },
  };
}

export function PriceHub({ k }: { k: DeptKey }) {
  const c = dept(k).cfg; const t = TEXT[k]; const m = npMeta(k);
  const groups = priceGroups(k);
  if (!groups.length) notFound(); // 데이터를 처음 받기 전에는 페이지를 열지 않는다
  const ex = groups.find((g) => g.key === t.example);
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: c.name, href: `/${c.slug}` }, { name: '비급여 진료비', href: base(k) }]} />
      <h1>{c.name} 비급여 진료비</h1>
      <p className="lead">
        {m.fetchedAt} 기준 건강보험심사평가원에 {c.name} 비급여 가격을 공개한 {t.scope}의 금액을 항목별로 모았습니다.
        {ex?.stat ? ` 예를 들어 ${ex.label}은 ${ex.stat.n}곳이 공개했고, 기관별 금액의 중간값은 ${won(ex.stat.median)}입니다.` : ''}
      </p>
      <div className="notice">
        <p>이 자료는 {t.scope}이 신고한 금액입니다. {t.clinic}의 가격은 이 공개 자료에 들어 있지 않습니다.</p>
        <p>같은 항목이라도 {t.vary}에 따라 금액이 다를 수 있습니다. 실제 비용은 해당 기관에 확인하세요. 금액이 낮거나 높다는 것이 진료의 질을 뜻하지는 않습니다.</p>
      </div>

      <h2>항목별 금액 요약</h2>
      <div className="table-wrap">
        <table>
          <caption>{c.name} 비급여 항목별 금액 (기관별 최저 금액 기준 중간값)</caption>
          <thead><tr><th>항목</th><th>공개 기관 수</th><th>최저</th><th>중간값</th><th>최고</th></tr></thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.key}>
                <td><Link href={`${base(k)}/${g.key}`}>{g.label}</Link></td>
                <td>{g.stat!.n}곳</td><td>{won(g.stat!.min)}</td><td>{won(g.stat!.median)}</td><td>{won(g.stat!.max)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>자료와 기준</h2>
      <ul>
        <li>출처: {m.source} (공공데이터포털 오픈API). {c.name} 진료가 있는 {t.scope} {m.targets}곳을 조회했습니다.</li>
        <li>중간값은 기관마다 해당 항목의 가장 낮은 금액 하나를 골라 계산했습니다. 제품이 여러 개인 기관이 통계를 끌고 가지 않게 하기 위해서입니다.</li>
        <li>매월 1일 다시 받습니다. 최신 금액과 의원급 금액은 <a href={HIRA_NPAY_URL} rel="nofollow noopener" target="_blank">심평원 비급여 진료비 정보</a>에서 확인할 수 있습니다.</li>
      </ul>

      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset',
        name: `${c.name} 비급여 진료비`, url: `${SITE_URL}${base(k)}`, dateModified: m.fetchedAt, inLanguage: 'ko',
        description: `${m.fetchedAt} 기준 건강보험심사평가원 비급여 진료비 공개 자료에서 ${t.scope}이 공개한 ${c.name} 비급여 항목 ${groups.length}개의 금액을 모은 자료입니다. 항목마다 공개 기관 수와 최저, 중간값, 최고 금액을 담았습니다.`,
        ...DATASET_ORG, license: 'https://www.kogl.or.kr/info/licenseType1.do',
        variableMeasured: groups.map((g) => g.label),
      }} />
    </>
  );
}

export const priceItemParams = (k: DeptKey) => priceGroups(k).map((g) => ({ item: g.key }));

export function priceItemMetadata(k: DeptKey, item: string): Metadata {
  const g = priceGroup(k, item); const m = npMeta(k);
  if (!g?.stat) return {};
  return {
    title: `${g.label} 비급여 가격 (${g.stat.n}곳)`,
    description: `${m.fetchedAt} 기준 건강보험심사평가원에 공개된 ${TEXT[k].scope} ${g.stat.n}곳의 ${g.label} 비급여 금액. 최저 ${won(g.stat.min)}, 중간값 ${won(g.stat.median)}, 최고 ${won(g.stat.max)}.`,
    alternates: { canonical: `${base(k)}/${g.key}` },
  };
}

export function PriceItem({ k, item }: { k: DeptKey; item: string }) {
  const c = dept(k).cfg; const t = TEXT[k]; const m = npMeta(k);
  const g = priceGroup(k, item);
  if (!g?.stat) notFound();
  const s = g.stat;
  const bySido = new Map<string, typeof g.rows>();
  for (const r of g.rows) bySido.set(r.clinic.sido, [...(bySido.get(r.clinic.sido) ?? []), r]);
  const multi = g.rows.some((r) => r.items.length > 1);
  const path = `${base(k)}/${g.key}`;
  return (
    <>
      <Crumbs items={[{ name: '홈', href: '/' }, { name: c.name, href: `/${c.slug}` }, { name: '비급여 진료비', href: base(k) }, { name: g.label, href: path }]} />
      <h1>{g.label} 비급여 가격</h1>
      <p className="lead">
        {m.fetchedAt} 기준 건강보험심사평가원에 {g.label} 비급여 금액을 공개한 {t.scope}은 {s.n}곳입니다.
        {g.label} 가격은 기관에 따라 {won(s.min)}부터 {won(s.max)}까지이고, 중간값은 {won(s.median)}입니다.
      </p>
      {g.official && <p className="muted">심평원 분류명: {g.official.name} (코드 {g.official.code})</p>}
      {g.info && (
        <p>
          {g.info.desc}{' '}
          <span className="source">출처: <a href={g.info.url} rel="noopener" target="_blank">{g.info.src}</a></span>
        </p>
      )}
      <div className="notice">
        <p>{t.scope}의 신고 금액이며 {t.clinic} 금액은 들어 있지 않습니다. 같은 항목이라도 {t.vary}에 따라 금액이 다르니 실제 비용은 해당 기관에 확인하세요.</p>
      </div>

      <h2>시도별 금액</h2>
      <div className="table-wrap">
        <table>
          <caption>{g.label} 시도별 금액 (기관별 최저 금액 기준)</caption>
          <thead><tr><th>시도</th><th>공개 기관 수</th><th>최저</th><th>중간값</th><th>최고</th></tr></thead>
          <tbody>
            {[...bySido.entries()].map(([sido, rows]) => { const x = statOf(rows)!; return (
              <tr key={sido}><td>{sido}</td><td>{x.n}곳</td><td>{won(x.min)}</td><td>{won(x.median)}</td><td>{won(x.max)}</td></tr>
            ); })}
          </tbody>
        </table>
      </div>

      <h2>기관별 금액</h2>
      <div className="table-wrap">
        <table>
          <caption>{g.label} 기관별 금액 ({s.n}곳, 시도·가나다순)</caption>
          <thead><tr><th>기관명</th><th>지역</th><th>종별</th><th>금액</th>{multi && <th>세부 항목</th>}<th>적용일</th><th>원문</th></tr></thead>
          <tbody>
            {g.rows.map((r) => (
              <tr key={r.clinic.id}>
                <td>{homeUrl(r.clinic.url) ? <a href={homeUrl(r.clinic.url)} rel="nofollow noopener" target="_blank">{r.clinic.name}</a> : r.clinic.name}</td>
                <td><Link href={areaHref(k, r.clinic)}>{r.clinic.sido} {r.clinic.sggu}</Link></td>
                <td>{r.clinic.type}</td>
                <td>{r.min === r.max ? won(r.min) : `${won(r.min)} ~ ${won(r.max)}`}</td>
                {multi && <td>{r.items.length > 1 ? `${r.items.length}개 제품·항목` : r.items[0].name}</td>}
                <td>{fmtFrom(r.items.map((x) => x.from).sort().at(-1)!)}</td>
                <td>{r.url ? <a href={r.url} rel="nofollow noopener" target="_blank">심평원</a> : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="source">출처: {m.source}. 기준일 {m.fetchedAt}. 최신 금액은 <a href={HIRA_NPAY_URL} rel="nofollow noopener" target="_blank">심평원 비급여 진료비 정보</a>에서 확인하세요.</p>
      <p><Link href={base(k)}>← {c.name} 비급여 항목 전체 보기</Link></p>

      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Dataset',
        name: `${g.label} 비급여 가격`, url: `${SITE_URL}${path}`, dateModified: m.fetchedAt,
        description: `${m.fetchedAt} 기준 건강보험심사평가원 비급여 진료비 공개 자료에서 ${t.scope}이 공개한 ${g.label} 금액을 모은 자료입니다. 공개 기관 ${s.n}곳, 최저 ${won(s.min)}, 중간값 ${won(s.median)}, 최고 ${won(s.max)}입니다.`, inLanguage: 'ko',
        ...DATASET_ORG, license: 'https://www.kogl.or.kr/info/licenseType1.do',
      }} />
    </>
  );
}
