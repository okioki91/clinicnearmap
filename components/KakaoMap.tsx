'use client';
import { useEffect, useRef } from 'react';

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
    s.onload = () => window.kakao.maps.load(() => resolve());
    s.onerror = reject;
    document.head.appendChild(s);
  });
  return loader;
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export default function KakaoMap({ points, label }: { points: MapPoint[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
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
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [points]);
  if (!KEY || points.length === 0) return null;
  return <div ref={ref} className="map-box" role="region" aria-label={label} />;
}
