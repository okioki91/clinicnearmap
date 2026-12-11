'use client';
import { useState } from 'react';

const OPTS = [
  { key: '', label: '전체' },
  { key: 'sat', label: '토요일 진료' },
  { key: 'sun', label: '일요일 진료' },
  { key: 'night', label: '평일 야간(19시 이후)' },
];

/** 바로 다음 형제 요소(.hf-scope)의 data-filter 를 바꿔 CSS로 행을 거른다. 기본 HTML에는 모든 행이 그대로 있다. */
export default function HoursFilter({ counts }: { counts: Record<string, number> }) {
  const [on, setOn] = useState('');
  const pick = (k: string) => {
    setOn(k);
    document.querySelectorAll<HTMLElement>('.hf-scope').forEach((el) => { if (k) el.dataset.filter = k; else delete el.dataset.filter; });
  };
  return (
    <div className="hf" role="group" aria-label="진료시간으로 거르기">
      {OPTS.map((o) => (
        <button key={o.key} type="button" aria-pressed={on === o.key} onClick={() => pick(o.key)}>
          {o.label}{o.key ? ` ${counts[o.key] ?? 0}` : ''}
        </button>
      ))}
    </div>
  );
}
