import Link from 'next/link';
import { SOURCE, asOfKo, fmtDate, type Clinic } from '../lib/data';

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

export function ClinicTable({ list, caption, showType = false }: { list: Clinic[]; caption: string; showType?: boolean }) {
  if (list.length === 0) return <p className="muted">{caption}: 해당 기관이 없습니다.</p>;
  return (
    <div className="table-wrap">
      <table>
        <caption>{caption} ({list.length.toLocaleString()}곳, 가나다순)</caption>
        <thead>
          <tr>
            <th scope="col">기관명</th>
            {showType && <th scope="col">종별</th>}
            <th scope="col">동</th>
            <th scope="col">주소</th>
            <th scope="col">전화</th>
            <th scope="col">개설일</th>
          </tr>
        </thead>
        <tbody>
          {list.map((c) => (
            <tr key={c.id}>
              <td>{c.url ? <a href={c.url} rel="nofollow noopener" target="_blank">{c.name}</a> : c.name}</td>
              {showType && <td>{c.type}</td>}
              <td>{c.dong ?? ''}</td>
              <td>{c.addr}</td>
              <td>{c.tel ? <a href={`tel:${c.tel}`}>{c.tel}</a> : ''}</td>
              <td>{fmtDate(c.opened)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
