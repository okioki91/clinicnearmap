'use client';
import { useEffect, useRef, useState } from 'react';

export type MapPoint = { name: string; lat: number; lng: number; tel: string | null; addr: string };

// 카카오 JavaScript 키는 브라우저에 공개되는 값이며, 카카오 개발자 콘솔에 등록한 도메인에서만 동작한다.
const KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY ?? '0399103dfbeb73e2594823eeb079ec07';

declare global { interface Window { kakao: any } }

let loader: Promise<void> | null = null;
function loadKakao(): Promise<void> {
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    if (window.kakao?.maps) return window.kakao.maps.load(() => resolve());
    const s = document.createElement('script');
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KEY}&autoload=false`;
    s.async = true;
    s.onload = () => {
      console.info('[map] SDK 로드됨', typeof window.kakao, typeof window.kakao?.maps);
      if (!window.kakao?.maps) return reject(new Error('kakao.maps 없음 (키 또는 도메인 확인)'));
      window.kakao.maps.load(() => resolve());
    };
    s.onerror = () => reject(new Error('SDK 스크립트를 받지 못함 (도메인 미등록, 차단 확장 프로그램 등)'));
    document.head.appendChild(s);
  });
  return loader;
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export default function KakaoMap({ points, label }: { points: MapPoint[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!KEY || !ref.current || points.length === 0) return;
    let cancelled = false;
    loadKakao().then(() => {
      if (cancelled || !ref.current) return;
      const { maps } = window.kakao;
      const map = new maps.Map(ref.current, { center: new maps.LatLng(points[0].lat, points[0].lng), level: 6 });
      map.addControl(new maps.ZoomControl(), maps.ControlPosition.RIGHT);
      const bounds = new maps.LatLngBounds();
      const info = new maps.InfoWindow({ removable: true });
      for (const p of points) {
        const pos = new maps.LatLng(p.lat, p.lng);
        bounds.extend(pos);
        const marker = new maps.Marker({ map, position: pos, title: p.name });
        maps.event.addListener(marker, 'click', () => {
          info.setContent(`<div style="padding:8px 10px;font-size:13px;line-height:1.5;min-width:180px"><strong>${esc(p.name)}</strong><br>${esc(p.addr)}${p.tel ? `<br>${esc(p.tel)}` : ''}</div>`);
          info.open(map, marker);
        });
      }
      if (points.length > 1) map.setBounds(bounds);
      console.info('[map] 지도 그림', points.length);
    }).catch((e) => { console.warn('[map] 실패', e); setError(String(e?.message ?? e)); });
    return () => { cancelled = true; };
  }, [points]);
  if (!KEY || points.length === 0) return null;
  return (
    <div ref={ref} className="map-box" role="region" aria-label={label}>
      {error && <p className="muted" style={{ padding: 16 }}>지도를 불러오지 못했습니다. 아래 표와 각 기관의 지도 버튼을 이용해 주세요. ({error})</p>}
    </div>
  );
}
