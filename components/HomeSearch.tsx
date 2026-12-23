'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SearchIndex } from '../lib/search';

type Dept = { key: string; slug: string; name: string };

/** 이름 비교용: 공백·기호를 빼고 소문자로 */
const norm = (s: string) => s.replace(/[^0-9A-Za-z가-힣]/g, '').toLowerCase();

/** 메인 검색창: 진료과 → 시·구·동 → 병원 이름(자동완성) 또는 지하철역을 골라 상세·목록·역 페이지로 바로 간다.
 *  진료과를 고르면 그 진료과 목록 파일(/search-index/<과>.json)을 한 번 받아 브라우저에서 거른다. */
export default function HomeSearch({ depts }: { depts: Dept[] }) {
  const router = useRouter();
  const [k, setK] = useState('');
  const [idx, setIdx] = useState<SearchIndex | null>(null);
  const [loading, setLoading] = useState(false);
  const [si, setSi] = useState(-1);
  const [gi, setGi] = useState(-1);
  const [dong, setDong] = useState('');
  const [q, setQ] = useState('');
  const [st, setSt] = useState('');
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [results, setResults] = useState<SearchIndex['c'] | null>(null);

  useEffect(() => {
    setIdx(null); setSi(-1); setGi(-1); setDong(''); setSt(''); setResults(null); setMsg('');
    if (!k) return;
    let alive = true;
    setLoading(true);
    fetch(`/search-index/${k}.json`).then((r) => r.json()).then((d: SearchIndex) => { if (alive) setIdx(d); })
      .catch(() => { if (alive) setMsg('목록을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [k]);

  const sido = idx && si >= 0 ? idx.r[si] : null;
  const sggu = sido && gi >= 0 ? sido[2][gi] : null;
  const stations = useMemo(() => (idx ? idx.s.filter((x) => !sido || x[2] === sido[1]) : []), [idx, sido]);

  /** 고른 지역·동 안에서 이름이 들어 있는 기관 */
  const match = (text: string) => {
    if (!idx) return [];
    const n = norm(text);
    if (!n) return [];
    return idx.c.filter((c) => (si < 0 || c[2] === si) && (gi < 0 || c[3] === gi) && (!dong || c[4] === dong) && norm(c[0]).includes(n));
  };
  const suggest = useMemo(() => (open && q.trim().length >= 1 ? match(q).slice(0, 8) : []), [q, open, idx, si, gi, dong]); // eslint-disable-line react-hooks/exhaustive-deps
  const where = (c: SearchIndex['c'][number]) => { const s = idx!.r[c[2]]; return `${s[1]} ${s[2][c[3]][1]}${c[4] ? ` ${c[4]}` : ''}`; };
  const href = (c: SearchIndex['c'][number]) => {
    const s = idx!.r[c[2]];
    return `/${idx!.k}/clinic/${c[1].startsWith('!') ? c[1].slice(1) : `${s[0]}-${s[2][c[3]][0]}-${c[1]}`}`;
  };

  function go(e: React.FormEvent) {
    e.preventDefault();
    setResults(null); setMsg('');
    if (!k) { setMsg('진료과를 먼저 골라 주세요.'); return; }
    if (!idx) { setMsg('목록을 불러오는 중입니다. 잠시 뒤 다시 눌러 주세요.'); return; }
    if (q.trim()) {
      const m = match(q);
      const exact = m.filter((c) => norm(c[0]) === norm(q));
      if (m.length === 1 || exact.length === 1) { router.push(href(exact.length === 1 ? exact[0] : m[0])); return; }
      if (!m.length) { setMsg(`"${q.trim()}"${sido ? `을(를) ${sggu ? `${sido[1]} ${sggu[1]}` : sido[1]}에서` : '을(를)'} 찾지 못했습니다. 지역을 넓히거나 이름 일부만 넣어 보세요.`); return; }
      setResults(m); return;
    }
    if (st) { router.push(`/${idx.k}/station/${st}`); return; }
    if (sido && sggu) { router.push(sggu[2] ? `/${idx.k}/${sido[0]}/${sggu[0]}${dong ? `?dong=${encodeURIComponent(dong)}` : ''}` : `/${idx.k}/${sido[0]}`); return; }
    if (sido) { router.push(`/${idx.k}/${sido[0]}`); return; }
    router.push(`/${idx.k}`);
  }

  return (
    <form className="home-search" onSubmit={go} role="search" aria-label="병원 찾기">
      <div className="hs-row">
        <label className="hs-f">
          <span>진료과</span>
          <select value={k} onChange={(e) => setK(e.target.value)}>
            <option value="">진료과 선택</option>
            {depts.map((d) => <option key={d.key} value={d.slug}>{d.name}</option>)}
          </select>
        </label>
        <label className="hs-f">
          <span>시·도</span>
          <select value={si} disabled={!idx} onChange={(e) => { setSi(Number(e.target.value)); setGi(-1); setDong(''); setSt(''); }}>
            <option value={-1}>{loading ? '불러오는 중' : '시·도 선택'}</option>
            {idx?.r.map((s, i) => <option key={s[0]} value={i}>{s[1]}</option>)}
          </select>
        </label>
        <label className="hs-f">
          <span>시·군·구</span>
          <select value={gi} disabled={!sido} onChange={(e) => { setGi(Number(e.target.value)); setDong(''); }}>
            <option value={-1}>시·군·구 선택</option>
            {sido?.[2].map((g, i) => <option key={g[0] + i} value={i}>{g[1]}</option>)}
          </select>
        </label>
        <label className="hs-f">
          <span>동</span>
          <select value={dong} disabled={!sggu} onChange={(e) => setDong(e.target.value)}>
            <option value="">동 선택</option>
            {sggu?.[3].map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
      </div>
      <div className="hs-row">
        <label className="hs-f hs-name">
          <span>병원 이름</span>
          <input
            type="search" value={q} disabled={!idx} autoComplete="off"
            placeholder={idx ? '이름 일부만 넣어도 됩니다' : '진료과를 먼저 고르세요'}
            onChange={(e) => { setQ(e.target.value); setOpen(true); setResults(null); }}
            onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
            role="combobox" aria-autocomplete="list" aria-expanded={suggest.length > 0} aria-controls={suggest.length > 0 ? 'hs-suggest' : undefined}
          />
          {suggest.length > 0 && (
            <ul className="hs-suggest" id="hs-suggest" role="listbox">
              {suggest.map((c) => (
                <li key={href(c)} role="option" aria-selected="false">
                  <a href={href(c)} onMouseDown={(e) => { e.preventDefault(); router.push(href(c)); }}>
                    <b>{c[0]}</b><small>{where(c)}</small>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </label>
        <label className="hs-f">
          <span>지하철역</span>
          <select value={st} disabled={!idx || !stations.length} onChange={(e) => setSt(e.target.value)}>
            <option value="">{idx && !stations.length ? '이 지역은 역 정보 없음' : '역 선택'}</option>
            {stations.map((s) => <option key={s[0]} value={s[0]}>{s[1]} ({s[3]})</option>)}
          </select>
        </label>
        <button type="submit" className="btn btn-main hs-go">근처 병원 찾기</button>
      </div>
      {msg && <p className="hs-msg" role="status">{msg}</p>}
      {results && (
        <div className="hs-results" role="status">
          <p>{results.length.toLocaleString()}곳이 찾아졌습니다. 가나다순{results.length > 30 ? '으로 30곳까지 보여 줍니다. 지역을 고르면 더 좁혀집니다' : '입니다'}.</p>
          <ul>
            {[...results].sort((a, b) => a[0].localeCompare(b[0], 'ko')).slice(0, 30).map((c) => (
              <li key={href(c)}><a href={href(c)}>{c[0]}</a> <small>{where(c)}</small></li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}
