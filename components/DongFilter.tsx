'use client';
import { useState } from 'react';

/** 동별 기관 수 카드. 누르면 바로 아래 표([data-dong-scope])에서 그 동의 행만 남긴다. 기본 HTML에는 모든 행이 그대로 있다. */
export default function DongFilter({ dongs, unit, label }: { dongs: { name: string; count: number }[]; unit: string; label: string }) {
  const [on, setOn] = useState<string | null>(null);
  const safe = (s: string) => s.replace(/["\\<>]/g, '');
  const picked = dongs.find((d) => d.name === on);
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
          아래 표에 {picked.name} {picked.count}곳만 보입니다. <button type="button" onClick={() => setOn(null)}>전체 보기</button>
          <style>{`[data-dong-scope] tr[data-row]:not([data-dong="${safe(picked.name)}"]){display:none}`}</style>
        </p>
      )}
    </>
  );
}
