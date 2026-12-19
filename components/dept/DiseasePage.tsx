import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SITE_URL, homeUrl } from '../../lib/data';
import { dept, type Clinic, type DeptKey } from '../../lib/dept';
import { detailOf } from '../../lib/clinic';
import { MIN_LOCAL, MIN_NATIONAL, MIN_SIDO_LOCALS, clinicsWithData, sidoDiseaseEntry, sidoDiseasePath, sidoDiseases, diseaseAsOf, diseaseBySlug, diseaseIndexPath, diseasePath, diseasesOf, hasDiseases, jo, localOf, localPath, withDataIn, type Disease, type Local } from '../../lib/disease';
import type { QA } from '../../lib/faq';
import { hoursFetchedAt, hoursOf, hoursPartial } from '../../lib/hours';
import Faq from '../Faq';
import HoursFilter from '../HoursFilter';
import KakaoMap from '../KakaoMap';
import { ClinicTable, Crumbs, JsonLd } from '../ui';
import { Source } from './Hub';

const NOTE = '심평원은 의원마다 최근 1년 동안 많이 진료한 질병 5개를 가나다순으로만 공개합니다. 그래서 이 목록은 그 질병이 5개 안에 들어간 의원을 모은 것이고, 몇 번째로 많은지나 진료를 잘하는지는 알 수 없습니다. 목록에 없는 의원도 그 질병을 진료할 수 있고, 비급여 진료는 집계에 들어가지 않습니다. 순위나 추천이 아닙니다.';
const clean = (x: string) => x.replace(/\s+/g, ' ').trim();

function DiseaseSource({ k }: { k: DeptKey }) {
  return <p className="source">다빈도 질병 출처: 건강보험심사평가원 병원진료정보조회서비스(의원별 다빈도 질병 5개), {diseaseAsOf(k)} 기준 최근 1년 건강보험 청구 자료. 다빈도 질병이 공개된 의원만 셉니다.</p>;
}

/** 표의 마지막 열: 이 의원의 다빈도 질병 5개, 보고 있는 질병은 굵게 */
const topCell = (k: DeptKey, name?: string) => ({
  head: '많이 진료한 질병',
  cell: (c: Clinic) => {
    const list = (detailOf(k, c.id)?.top?.list ?? []).map(clean);
    return <span className="muted">{list.map((x, i) => <span key={x}>{i > 0 && ', '}{x === name ? <strong>{x}</strong> : x}</span>)}</span>;
  },
});

const crumbsBase = (k: DeptKey) => { const c = dept(k).cfg; return [{ name: '홈', href: '/' }, { name: c.name, href: `/${c.slug}` }, { name: '질병으로 찾기', href: diseaseIndexPath(k) }]; };
const ld = (items: { name: string; href: string }[]) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.slice(1).map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: `${SITE_URL}${x.href}` })),
});
const itemList = (k: DeptKey, name: string, url: string, list: Clinic[]) => ({
  '@context': 'https://schema.org', '@type': 'ItemList', name, url, numberOfItems: list.length, description: '가나다순 (순위 아님)',
  itemListElement: list.slice(0, 200).map((c, i) => ({
    '@type': 'ListItem', position: i + 1,
    item: {
      '@type': 'MedicalClinic', name: c.name, telephone: c.tel ?? undefined, url: homeUrl(c.url), medicalSpecialty: k === 'eye' ? 'https://schema.org/Optometric' : 'https://schema.org/Musculoskeletal',
      address: { '@type': 'PostalAddress', streetAddress: c.addr, addressLocality: c.sggu, addressRegion: c.sido, addressCountry: 'KR' },
    },
  })),
});

/* ───────── 질병 목록 (/eye/disease) ───────── */

export function diseaseIndexMetadata(k: DeptKey): Metadata {
  const D = dept(k); const c = D.cfg;
  return {
    title: `질병으로 찾는 ${c.name} (${diseasesOf(k).slice(0, 4).map((d) => d.name.replace(/\s*\([^)]*\)/g, '')).join(', ')} 등)`,
    description: `심평원이 공개한 의원별 다빈도 질병으로 ${c.main}을 찾습니다. ${diseasesOf(k).slice(0, 6).map((d) => `${d.name} ${d.clinics.length.toLocaleString()}곳`).join(', ')}. 지역별 목록과 진료시간. 순위나 추천이 아닙니다.`,
    alternates: { canonical: diseaseIndexPath(k) },
  };
}

export function DiseaseIndex({ k }: { k: DeptKey }) {
  if (!hasDiseases(k)) notFound();
  const D = dept(k); const c = D.cfg;
  const all = diseasesOf(k); const total = D.ALL.filter(c.isMain).length; const n = clinicsWithData(k).length;
  const crumbs = crumbsBase(k);
  const qa: QA[] = [
    { q: `${c.main}에서 가장 많이 진료하는 질병은 무엇인가요?`, a: `심평원이 다빈도 질병을 공개한 ${c.main} ${n.toLocaleString()}곳 가운데 ${all.slice(0, 3).map((d) => `${d.name}(${d.clinics.length.toLocaleString()}곳)`).join(', ')}${jo(all[2]?.name ?? all[0].name, '이', '가')} 5개 안에 가장 많이 들어 있습니다. ${diseaseAsOf(k)} 기준 최근 1년 건강보험 청구 자료입니다.` },
    { q: '목록에 없는 의원은 그 질병을 진료하지 않나요?', a: '아닙니다. 심평원은 의원마다 많이 진료한 질병 5개만 공개하므로, 5개 밖의 질병은 알 수 없습니다. 진료 여부는 의원에 직접 확인하세요.' },
  ];
  return (
    <>
      <Crumbs items={crumbs} />
      <h1>질병으로 찾는 {c.name}</h1>
      <p className="lead">
        전국 {c.main} {total.toLocaleString()}곳 가운데 심평원이 최근 1년 동안 많이 진료한 질병 5개를 공개한 곳은 {n.toLocaleString()}곳입니다({diseaseAsOf(k)} 기준).
        {' '}질병 이름을 누르면 그 질병이 5개 안에 들어간 의원을 지역별로 볼 수 있습니다.
      </p>
      <p className="muted">{NOTE}</p>
      <ul className="grid">
        {all.map((d) => <li key={d.slug}><Link href={diseasePath(k, d)}>{d.name} <span>{d.clinics.length.toLocaleString()}곳</span></Link></li>)}
      </ul>
      <p className="muted">숫자는 그 질병이 다빈도 질병 5개 안에 들어간 {c.main} 수입니다. 전국 {MIN_NATIONAL}곳 이상에서 나온 질병만 보여 줍니다.</p>
      <Faq qa={qa} />
      <DiseaseSource k={k} />
      <Source k={k} />
      <JsonLd data={ld(crumbs)} />
    </>
  );
}

/* ───────── 질병 하나, 전국 (/eye/disease/cataract) ───────── */

export const diseaseParams = (k: DeptKey) => diseasesOf(k).map((d) => ({ disease: d.slug }));

export function diseaseMetadata(k: DeptKey, slug: string): Metadata {
  const d = diseaseBySlug(k, slug); if (!d) return {};
  const D = dept(k); const c = D.cfg;
  return {
    title: `${d.name}${jo(d.name, '을', '를')} 많이 진료한 ${c.main} 전국 ${d.clinics.length.toLocaleString()}곳 (지역별)`,
    description: `심평원 다빈도 질병 자료(${diseaseAsOf(k)} 기준)에서 ${d.name}${jo(d.name, '이', '가')} 5개 안에 들어간 ${c.main} ${d.clinics.length.toLocaleString()}곳을 시군구별로 정리했습니다. 주소, 전화, 진료시간. 순위나 추천이 아닙니다.`,
    alternates: { canonical: diseasePath(k, d) },
  };
}

export function DiseaseNational({ k, slug }: { k: DeptKey; slug: string }) {
  const d = diseaseBySlug(k, slug); if (!d) notFound();
  const D = dept(k); const c = D.cfg;
  const n = clinicsWithData(k).length;
  const pct = Math.round((d.clinics.length / n) * 100);
  const bySido = new Map<string, Local[]>();
  for (const l of d.locals) bySido.set(l.sido.name, [...(bySido.get(l.sido.name) ?? []), l]);
  const inLocals = d.locals.reduce((a, l) => a + l.clinics.length, 0);
  // 함께 많이 나온 질병
  const co = new Map<string, number>();
  for (const x of d.clinics) for (const y of (detailOf(k, x.id)?.top?.list ?? []).map(clean)) if (y !== d.name) co.set(y, (co.get(y) ?? 0) + 1);
  const coTop = [...co.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const others = diseasesOf(k).filter((x) => x.slug !== d.slug);
  const crumbs = [...crumbsBase(k), { name: d.name, href: diseasePath(k, d) }];
  const topLocal = [...d.locals].sort((a, b) => b.clinics.length - a.clinics.length)[0];
  const qa: QA[] = [
    { q: `${d.name} 진료를 많이 하는 ${c.main}${jo(c.main, '은', '는')} 몇 곳인가요?`, a: `심평원이 다빈도 질병을 공개한 ${c.main} ${n.toLocaleString()}곳 가운데 ${d.name}${jo(d.name, '이', '가')} 5개 안에 들어간 곳은 ${d.clinics.length.toLocaleString()}곳(${pct}%)입니다. ${diseaseAsOf(k)} 기준 최근 1년 건강보험 청구 자료입니다.` },
    ...(topLocal ? [{ q: `${d.name}${jo(d.name, '을', '를')} 많이 진료한 ${c.main}${jo(c.main, '이', '가')} 많은 지역은 어디인가요?`, a: `시군구로 나누면 ${[...d.locals].sort((a, b) => b.clinics.length - a.clinics.length).slice(0, 3).map((l) => `${l.sggu.fullName}(${l.clinics.length}곳)`).join(', ')} 순입니다. 의원 수가 많은 지역일수록 많게 나옵니다.` }] : []),
    ...(coTop.length ? [{ q: `${d.name}${jo(d.name, '을', '를')} 많이 진료한 ${c.main}에서는 어떤 질병을 함께 많이 보나요?`, a: `이 ${d.clinics.length.toLocaleString()}곳의 다빈도 질병 5개에 함께 들어간 질병은 ${coTop.map(([x, v]) => `${x}(${v.toLocaleString()}곳)`).join(', ')} 순으로 많습니다.` }] : []),
    { q: '목록에 없는 의원은 이 질병을 진료하지 않나요?', a: '아닙니다. 심평원은 의원마다 많이 진료한 질병 5개만 공개하므로, 5개 밖의 질병은 알 수 없습니다. 진료 여부는 의원에 직접 확인하세요.' },
  ];
  return (
    <>
      <Crumbs items={crumbs} />
      <h1>{d.name}{jo(d.name, '을', '를')} 많이 진료한 {c.main}</h1>
      <p className="lead">
        {diseaseAsOf(k)} 기준 심평원이 다빈도 질병을 공개한 {c.main} {n.toLocaleString()}곳 가운데 {d.name}{jo(d.name, '이', '가')} 많이 진료한 질병 5개 안에 들어간 곳은 {d.clinics.length.toLocaleString()}곳({pct}%)입니다.
        {coTop.length ? ` 이 의원들에서 함께 많이 나온 질병은 ${coTop.slice(0, 3).map(([x]) => x).join(', ')}입니다.` : ''}
      </p>
      <p className="muted">{NOTE}</p>
      <h2>지역별 {d.name} {c.main}</h2>
      <p className="muted">한 시군구에 {MIN_LOCAL}곳 이상인 곳만 지역 페이지를 만들었습니다 ({d.locals.length}개 지역, {inLocals.toLocaleString()}곳). 시도는 가나다순입니다.</p>
      {[...bySido.entries()].map(([sido, ls]) => (
        <section key={sido}>
          <h3>{(() => { const x = sidoDiseases(k, d).find((y) => y.sido.name === sido); return x ? <Link href={sidoDiseasePath(k, d, x.sido)}>{sido} <span className="muted">({x.clinics.length}곳)</span></Link> : sido; })()}</h3>
          <ul className="grid">
            {ls.map((l) => <li key={l.sggu.code}><Link href={localPath(k, d, l)} prefetch={false}>{l.sggu.name} <span>{l.clinics.length}곳</span></Link></li>)}
          </ul>
        </section>
      ))}
      <Faq qa={qa} />
      <h2>다른 질병으로 찾기</h2>
      <ul className="grid">{others.map((x) => <li key={x.slug}><Link href={diseasePath(k, x)}>{x.name} <span>{x.clinics.length.toLocaleString()}곳</span></Link></li>)}</ul>
      <DiseaseSource k={k} />
      <Source k={k} />
      <JsonLd data={ld(crumbs)} />
    </>
  );
}

/* ───────── 질병 하나, 시군구 (/eye/disease/cataract/seoul/gangnam-gu) ───────── */

export const localParams = (k: DeptKey) => diseasesOf(k).flatMap((d) => d.locals.map((l) => ({ disease: d.slug, sido: l.sido.slug, sggu: l.sggu.slug })));

export function localMetadata(k: DeptKey, p: { disease: string; sido: string; sggu: string }): Metadata {
  const d = diseaseBySlug(k, p.disease); const l = d && localOf(k, d, p.sido, p.sggu);
  if (!d || !l) return {};
  const D = dept(k); const c = D.cfg;
  return {
    title: `${l.sggu.fullName} ${d.name} ${c.name} ${l.clinics.length}곳 (심평원 다빈도 질병 기준)`,
    description: `${l.sggu.fullName} ${c.main} 가운데 ${d.name}${jo(d.name, '이', '가')} 최근 1년 많이 진료한 질병 5개 안에 들어간 ${l.clinics.length}곳의 주소, 전화, 진료시간. 심평원 ${diseaseAsOf(k)} 기준 자료, 가나다순이며 순위나 추천이 아닙니다.`,
    alternates: { canonical: localPath(k, d, l) },
  };
}

export default function DiseaseLocal({ k, p }: { k: DeptKey; p: { disease: string; sido: string; sggu: string } }) {
  const d = diseaseBySlug(k, p.disease); const l = d && localOf(k, d, p.sido, p.sggu);
  if (!d || !l) notFound();
  const D = dept(k); const c = D.cfg;
  const path = localPath(k, d, l); const url = `${SITE_URL}${path}`;
  const total = l.sggu.items.filter(c.isMain).length;
  const withData = withDataIn(k, l.sggu.code);
  const list = l.clinics;
  const hcount = { sat: 0, sun: 0, night: 0, reg: 0 };
  for (const x of list) { const h = hoursOf(x.id); if (!h) continue; hcount.reg++; if (h.sat) hcount.sat++; if (h.sun) hcount.sun++; if (h.night) hcount.night++; }
  const withHours = hcount.reg > 0;
  const dongs = new Map<string, number>();
  for (const x of list) if (x.dong) dongs.set(x.dong, (dongs.get(x.dong) ?? 0) + 1);
  const dongList = [...dongs.entries()].sort((a, b) => b[1] - a[1]);
  const otherHere = diseasesOf(k).flatMap((x) => { if (x.slug === d.slug) return []; const y = x.locals.find((z) => z.sggu.code === l.sggu.code); return y ? [{ x, y }] : []; });
  const sameSido = d.locals.filter((x) => x.sido.code === l.sido.code && x.sggu.code !== l.sggu.code);
  const crumbs = [...crumbsBase(k), { name: d.name, href: diseasePath(k, d) }, { name: l.sggu.fullName, href: path }];
  const qa: QA[] = [
    { q: `${l.sggu.fullName}에서 ${d.name}${jo(d.name, '을', '를')} 많이 진료한 ${c.main}${jo(c.main, '은', '는')} 몇 곳인가요?`, a: `${l.sggu.fullName} ${c.main} ${total}곳 가운데 심평원이 다빈도 질병을 공개한 곳은 ${withData}곳이고, 이 중 ${d.name}${jo(d.name, '이', '가')} 5개 안에 들어간 곳은 ${list.length}곳입니다(${diseaseAsOf(k)} 기준).${dongList.length > 1 ? ` 동별로는 ${dongList.slice(0, 3).map(([x, v]) => `${x} ${v}곳`).join(', ')} 순입니다.` : ''}` },
    ...(withHours ? [{ q: `이 가운데 토요일이나 저녁에 진료하는 곳이 있나요?`, a: `진료시간이 등록된 ${hcount.reg}곳 가운데 토요일 진료 ${hcount.sat}곳, 평일 19시 이후 진료 ${hcount.night}곳, 일요일 진료 ${hcount.sun}곳입니다(${hoursFetchedAt(k)} 기준). 진료시간을 등록하지 않은 곳은 세지 못했으니 전화로 확인하세요.` }] : []),
    { q: '목록에 없는 의원은 이 질병을 진료하지 않나요?', a: '아닙니다. 심평원은 의원마다 많이 진료한 질병 5개만 공개하므로, 5개 밖의 질병은 알 수 없습니다. 진료 여부는 의원에 직접 확인하세요.' },
  ];
  return (
    <>
      <Crumbs items={crumbs} />
      <h1>{l.sggu.fullName} {d.name} {c.name}</h1>
      <p className="lead">
        {l.sggu.fullName}에 등록된 {c.main} {total}곳 가운데 심평원이 다빈도 질병을 공개한 곳은 {withData}곳이고, 이 중 {d.name}{jo(d.name, '이', '가')} 최근 1년 동안 많이 진료한 질병 5개 안에 들어간 곳은 {list.length}곳입니다({diseaseAsOf(k)} 기준).
        {dongList.length > 1 ? ` 동별로는 ${dongList.slice(0, 3).map(([x, v]) => `${x} ${v}곳`).join(', ')} 순입니다.` : ''}
      </p>
      <p className="muted">{NOTE}</p>

      <KakaoMap label={`${l.sggu.fullName} ${d.name} ${c.name} 위치 지도`} points={list.filter((x) => x.x && x.y).map((x) => ({ id: x.id, name: x.name, lat: x.y!, lng: x.x!, tel: x.tel, addr: x.addr }))} />

      <h2>{l.sggu.name} {d.name} {c.main} {list.length}곳</h2>
      {withHours && (
        <>
          <p className="muted">진료시간 정보가 있는 곳은 {list.length}곳 중 {hcount.reg}곳입니다 ({hoursFetchedAt(k)} 기준). *는 요일마다 끝나는 시간이 다르다는 뜻이고, (중)은 심평원에 없어 국립중앙의료원 병·의원 찾기 자료로 채운 시간입니다.{hoursPartial(k) ? ' 진료시간은 며칠에 걸쳐 나눠 받고 있어 아직 일부만 반영되었습니다.' : ''}</p>
          <HoursFilter counts={hcount} />
        </>
      )}
      <div className="hf-scope"><ClinicTable k={k} list={list} caption={`${l.sggu.fullName} ${d.name} ${c.main}`} mapLinked showHours={withHours} hideOpened extra={topCell(k, d.name)} /></div>
      <p><Link href={D.sgguPath(l.sido, l.sggu)}>{l.sggu.fullName} {c.name} 전체 목록 ({total}곳) →</Link></p>

      <Faq qa={qa} />

      {otherHere.length > 0 && (
        <>
          <h2>{l.sggu.name}에서 다른 질병으로 찾기</h2>
          <ul className="grid">{otherHere.map(({ x, y }) => <li key={x.slug}><Link href={localPath(k, x, y)} prefetch={false}>{x.name} <span>{y.clinics.length}곳</span></Link></li>)}</ul>
        </>
      )}
      {sameSido.length > 0 && (
        <>
          <h2>{l.sido.name} 다른 지역 {d.name} {c.name}</h2>
          <ul className="grid">{sameSido.map((x) => <li key={x.sggu.code}><Link href={localPath(k, d, x)} prefetch={false}>{x.sggu.name} <span>{x.clinics.length}곳</span></Link></li>)}</ul>
        </>
      )}
      {sidoDiseaseEntry(k, d, l.sido.slug) && <p><Link href={sidoDiseasePath(k, d, l.sido)}>{l.sido.name} 전체 {d.name} {c.main} 보기 ({sidoDiseaseEntry(k, d, l.sido.slug)!.clinics.length}곳) →</Link></p>}
      <p><Link href={diseasePath(k, d)}>전국 {d.name} {c.main} 보기 ({d.clinics.length.toLocaleString()}곳) →</Link></p>
      <DiseaseSource k={k} />
      <Source k={k} />
      <JsonLd data={ld(crumbs)} />
      <JsonLd data={itemList(k, `${l.sggu.fullName} ${d.name} ${c.main}`, url, list)} />
    </>
  );
}

/* ───────── 질병 하나, 시도 (/eye/disease/cataract/daejeon) ───────── */

export function sidoDiseaseMetadata(k: DeptKey, p: { disease: string; sido: string }): Metadata {
  const d = diseaseBySlug(k, p.disease); const x = d && sidoDiseaseEntry(k, d, p.sido);
  if (!d || !x) return {};
  const c = dept(k).cfg;
  return {
    title: `${x.sido.name} ${d.name} ${c.name} ${x.clinics.length}곳 (시군구별, 심평원 다빈도 질병 기준)`,
    description: `${x.sido.name} ${c.main} 가운데 ${d.name}${jo(d.name, '이', '가')} 최근 1년 많이 진료한 질병 5개 안에 들어간 ${x.clinics.length}곳. ${x.locals.map((l) => `${l.sggu.name} ${l.clinics.length}곳`).join(', ')}. 주소, 전화, 진료시간. 심평원 ${diseaseAsOf(k)} 기준, 순위나 추천이 아닙니다.`,
    alternates: { canonical: sidoDiseasePath(k, d, x.sido) },
  };
}

export function DiseaseSido({ k, p }: { k: DeptKey; p: { disease: string; sido: string } }) {
  const d = diseaseBySlug(k, p.disease); const x = d && sidoDiseaseEntry(k, d, p.sido);
  if (!d || !x) notFound();
  const D = dept(k); const c = D.cfg; const s = x.sido;
  const path = sidoDiseasePath(k, d, s); const url = `${SITE_URL}${path}`;
  const total = s.items.filter(c.isMain).length;
  const list = [...x.clinics].sort((a, b) => a.sggu.localeCompare(b.sggu, 'ko') || a.name.localeCompare(b.name, 'ko'));
  const bySggu = new Map<string, number>();
  for (const y of list) bySggu.set(y.sggu, (bySggu.get(y.sggu) ?? 0) + 1);
  const sgguList = [...bySggu.entries()].sort((a, b) => b[1] - a[1]);
  const hcount = { sat: 0, sun: 0, night: 0, reg: 0 };
  for (const y of list) { const h = hoursOf(y.id); if (!h) continue; hcount.reg++; if (h.sat) hcount.sat++; if (h.sun) hcount.sun++; if (h.night) hcount.night++; }
  const withHours = hcount.reg > 0;
  const otherHere = diseasesOf(k).flatMap((o) => { if (o.slug === d.slug) return []; const y = sidoDiseaseEntry(k, o, s.slug); return y ? [{ o, y }] : []; });
  const crumbs = [...crumbsBase(k), { name: d.name, href: diseasePath(k, d) }, { name: s.name, href: path }];
  const qa: QA[] = [
    { q: `${s.name}에서 ${d.name}${jo(d.name, '을', '를')} 많이 진료한 ${c.main}${jo(c.main, '은', '는')} 몇 곳인가요?`, a: `${s.name} ${c.main} ${total}곳 가운데 심평원이 다빈도 질병을 공개한 곳은 ${x.withData}곳이고, 이 중 ${d.name}${jo(d.name, '이', '가')} 5개 안에 들어간 곳은 ${list.length}곳입니다(${diseaseAsOf(k)} 기준). 시군구별로는 ${sgguList.map(([n, v]) => `${n} ${v}곳`).join(', ')}입니다.` },
    { q: `이 목록의 ${c.main}에서 ${d.name} 수술도 하나요?`, a: `이 자료로는 알 수 없습니다. 심평원 다빈도 질병은 진료한 질병 이름만 알려 주고, 수술이나 특정 치료를 했는지는 담고 있지 않습니다. 수술 여부와 일정은 의원에 직접 확인하세요.` },
    ...(withHours ? [{ q: '이 가운데 토요일이나 저녁에 진료하는 곳이 있나요?', a: `진료시간이 등록된 ${hcount.reg}곳 가운데 토요일 진료 ${hcount.sat}곳, 평일 19시 이후 진료 ${hcount.night}곳, 일요일 진료 ${hcount.sun}곳입니다(${hoursFetchedAt(k)} 기준). 등록하지 않은 곳은 세지 못했으니 전화로 확인하세요.` }] : []),
    { q: '목록에 없는 의원은 이 질병을 진료하지 않나요?', a: '아닙니다. 심평원은 의원마다 많이 진료한 질병 5개만 공개하므로, 5개 밖의 질병은 알 수 없습니다. 진료 여부는 의원에 직접 확인하세요.' },
  ];
  return (
    <>
      <Crumbs items={crumbs} />
      <h1>{s.name} {d.name} {c.name}</h1>
      <p className="lead">
        {s.name}에 등록된 {c.main} {total}곳 가운데 심평원이 다빈도 질병을 공개한 곳은 {x.withData}곳이고, 이 중 {d.name}{jo(d.name, '이', '가')} 최근 1년 동안 많이 진료한 질병 5개 안에 들어간 곳은 {list.length}곳입니다({diseaseAsOf(k)} 기준).
        {' '}시군구별로는 {sgguList.slice(0, 3).map(([n, v]) => `${n} ${v}곳`).join(', ')} 순입니다.
      </p>
      <p className="muted">{NOTE} 수술이나 특정 치료를 하는지도 이 자료로는 알 수 없습니다.</p>

      <KakaoMap label={`${s.name} ${d.name} ${c.name} 위치 지도`} points={list.filter((y) => y.x && y.y).map((y) => ({ id: y.id, name: y.name, lat: y.y!, lng: y.x!, tel: y.tel, addr: y.addr }))} />

      <h2>시군구별 {d.name} {c.main}</h2>
      <ul className="grid">
        {x.locals.map((l) => <li key={l.sggu.code}><Link href={localPath(k, d, l)} prefetch={false}>{l.sggu.name} <span>{l.clinics.length}곳</span></Link></li>)}
      </ul>
      <p className="muted">한 시군구에 {MIN_LOCAL}곳 이상인 곳만 지역 페이지가 있습니다. 시도 페이지는 시군구 페이지가 {MIN_SIDO_LOCALS}개 이상인 시도에만 만듭니다.</p>

      <h2>{s.name} {d.name} {c.main} {list.length}곳</h2>
      {withHours && (
        <>
          <p className="muted">진료시간 정보가 있는 곳은 {list.length}곳 중 {hcount.reg}곳입니다 ({hoursFetchedAt(k)} 기준). *는 요일마다 끝나는 시간이 다르다는 뜻이고, (중)은 심평원에 없어 국립중앙의료원 병·의원 찾기 자료로 채운 시간입니다.{hoursPartial(k) ? ' 진료시간은 며칠에 걸쳐 나눠 받고 있어 아직 일부만 반영되었습니다.' : ''}</p>
          <HoursFilter counts={hcount} />
        </>
      )}
      <div className="hf-scope"><ClinicTable k={k} list={list} caption={`${s.name} ${d.name} ${c.main} (시군구·가나다순)`} showSggu mapLinked showHours={withHours} hideOpened extra={topCell(k, d.name)} /></div>
      <p><Link href={D.sidoPath(s)}>{s.name} {c.name} 전체 목록 ({total}곳) →</Link></p>

      <Faq qa={qa} />

      {otherHere.length > 0 && (
        <>
          <h2>{s.name}에서 다른 질병으로 찾기</h2>
          <ul className="grid">{otherHere.map(({ o, y }) => <li key={o.slug}><Link href={sidoDiseasePath(k, o, s)} prefetch={false}>{o.name} <span>{y.clinics.length}곳</span></Link></li>)}</ul>
        </>
      )}
      <p><Link href={diseasePath(k, d)}>전국 {d.name} {c.main} 보기 ({d.clinics.length.toLocaleString()}곳) →</Link></p>
      <DiseaseSource k={k} />
      <Source k={k} />
      <JsonLd data={ld(crumbs)} />
      <JsonLd data={itemList(k, `${s.name} ${d.name} ${c.main}`, url, list)} />
    </>
  );
}

export type { Disease };
