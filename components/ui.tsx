import Link from 'next/link';
import { clinicPath } from '../lib/clinic';
import type { DeptKey } from '../lib/dept';
import { SOURCE, asOfKo, fmtDate, homeUrl, type Clinic } from '../lib/data';
import { hoursOf, NMC_HOURS } from '../lib/hours';

/** 표에서는 시도·시군구와 괄호 속 동을 빼고 보여 준다 (원래 주소는 CSV와 스키마에 그대로) */
export const shortAddr = (c: Clinic) =>
  c.addr.replace(/^\S+(특별시|광역시|특별자치시|특별자치도|도)\s+/, '').replace(new RegExp(`^${c.sggu}\\s+`), '').replace(/\s*\([^)]*\)\s*$/, '').replace(/[,\s]+$/, '');

export const naverMap = (c: Clinic) =>
  `https://map.naver.com/p/search/${encodeURIComponent(`${c.name} ${c.sggu}`)}`;

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

export function Crumbs({ items }: { items: { name: string; href: string }[] }) {
  return (
    <nav className="crumbs" aria-label="현재 위치">
      {items.map((c, i) => (
        <span key={c.href}>
          {i > 0 && ' › '}
          {i < items.length - 1 ? <Link href={c.href}>{c.name}</Link> : <span aria-current="page">{c.name}</span>}
        </span>
      ))}
    </nav>
  );
}

export function SourceNote() {
  return (
    <p className="source">
      출처: {SOURCE}. 기준일 {asOfKo()}. 기준일 이후 바뀐 내용은 반영되지 않았을 수 있으니 방문 전 해당 기관에 확인하세요.
    </p>
  );
}

/** dist 를 주면 '역에서' 거리 열이 생기고, 목록은 받은 순서(가까운 순) 그대로 보여 준다 */
export function ClinicTable({ list, caption, showType = false, showSggu = false, mapLinked = false, showHours = false, k, dist, hideOpened = false, extra }: { k?: DeptKey; list: Clinic[]; caption: string; showType?: boolean; showSggu?: boolean; mapLinked?: boolean; showHours?: boolean; dist?: Record<string, string>; hideOpened?: boolean; extra?: { head: string; cell: (c: Clinic) => React.ReactNode } }) {
  if (list.length === 0) return <p className="muted">{caption}: 해당 기관이 없습니다.</p>;
  return (
    <div className="table-wrap">
      <table>
        <caption>{caption} ({list.length.toLocaleString()}곳, {dist ? '가까운 순' : '가나다순'})</caption>
        <thead>
          <tr>
            <th scope="col">기관명</th>
            {showType && <th scope="col">종별</th>}
            {dist && <th scope="col" className="num">역에서</th>}
            {showSggu && <th scope="col">시군구</th>}
            <th scope="col">동</th>
            <th scope="col">주소</th>
            <th scope="col">전화</th>
            {showHours && <th scope="col">진료시간</th>}
            {extra && <th scope="col">{extra.head}</th>}
            {!hideOpened && <th scope="col">개설일</th>}
          </tr>
        </thead>
        <tbody>
          {list.map((c) => { const h = showHours ? hoursOf(c.id) : null; return (
            <tr key={c.id} data-row="" data-dong={c.dong ?? '기타'} data-sat={h?.sat ? '' : undefined} data-sun={h?.sun ? '' : undefined} data-night={h?.night ? '' : undefined}>
              <td>{k && clinicPath(k, c) ? <Link href={clinicPath(k, c)!} prefetch={false}>{c.name}</Link> : homeUrl(c.url) ? <a href={homeUrl(c.url)} rel="nofollow noopener" target="_blank">{c.name}</a> : c.name}</td>
              {showType && <td>{c.type}</td>}
              {dist && <td className="num">{dist[c.id]}</td>}
              {showSggu && <td>{c.sggu}</td>}
              <td>{c.dong ?? ''}</td>
              <td>
                <a className="map" href={naverMap(c)} target="_blank" rel="nofollow noopener" aria-label={`${c.name} 네이버 지도에서 보기 (새 창)`} title="네이버 지도에서 보기">
                  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>
                </a>{' '}
                {mapLinked && c.x && c.y ? (
                  <button type="button" className="addr-btn" data-map-id={c.id} title="위 지도에서 위치 보기">{shortAddr(c)}</button>
                ) : shortAddr(c)}
              </td>
              <td>{c.tel ? <a href={`tel:${c.tel}`}>{c.tel}</a> : ''}</td>
              {showHours && (
                <td className="hours" title={[h?.lunch && `점심시간 ${h.lunch}`, h?.manual && `운영자가 ${h.manual.source}에서 확인 (${h.manual.checked})`, h?.nmc && `심평원에 없어 ${NMC_HOURS.source} 자료로 채움 (${NMC_HOURS.fetchedAt})`].filter(Boolean).join(' / ') || undefined}>
                  {h ? <>{h.text}{h.manual && <span className="up"> (업)</span>}{h.nmc && <span className="up"> (중)</span>}</> : <span className="muted">미등록</span>}
                </td>
              )}
              {extra && <td>{extra.cell(c)}</td>}
              {!hideOpened && <td>{fmtDate(c.opened)}</td>}
            </tr>
          ); })}
        </tbody>
      </table>
    </div>
  );
}
