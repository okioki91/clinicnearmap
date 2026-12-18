'use client';
import { useEffect, useState } from 'react';
import { scrollToMap, setMapGroup } from './KakaoMap';

/** 동별 기관 수 카드. 누르면 위 지도의 핀과 바로 아래 표([data-dong-scope])에서 그 동만 남긴다. 기본 HTML에는 모든 행이 그대로 있다. pins 는 좌표가 있어 지도에 찍히는 수. */
export default function DongFilter({ dongs, unit, label }: { dongs: { name: string; count: number; pins?: number }[]; unit: string; label: string }) {
  const [on, setOn] = useState<string | null>(null);
  const safe = (s: string) => s.replace(/["\\<>]/g, '');
  const picked = dongs.find((d) => d.name === on);
  const mapped = dongs.some((d) => d.pins);
  useEffect(() => { if (mapped) setMapGroup(on); }, [on, mapped]);
  useEffect(() => () => setMapGroup(null), []);
  // 메인 검색창에서 동을 골라 들어오면(?dong=) 그 동을 눌러 둔 상태로 연다
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('dong');
    if (q && dongs.some((d) => d.name === q)) setOn(q);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const missing = picked && mapped ? picked.count - (picked.pins ?? 0) : 0;
  return (
    <>
      <ul className="grid" role="group" aria-label={label}>
        {dongs.map((d) => (
          <li key={d.name}>
            <button type="button" aria-pressed={on === d.name} onClick={() => setOn(on === d.name ? null : d.name)}>
              {d.name} {unit} <span>{d.count}곳</span>
            </button>
          </li>
        ))}
      </ul>
      {picked && (
        <p className="dong-on" role="status">
          {mapped ? '지도와 아래 표에' : '아래 표에'} {picked.name} {picked.count}곳만 보입니다.{missing > 0 ? ` 좌표가 없는 ${missing}곳은 지도에 나오지 않습니다.` : ''}
          {mapped && <button type="button" onClick={scrollToMap}>지도 보기</button>}
          <button type="button" onClick={() => setOn(null)}>전체 보기</button>
          <style>{`[data-dong-scope] tr[data-row]:not([data-dong="${safe(picked.name)}"]){display:none}`}</style>
        </p>
      )}
    </>
  );
}
