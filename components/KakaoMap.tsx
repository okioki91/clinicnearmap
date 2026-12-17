'use client';
import { useEffect, useRef, useState } from 'react';

export type MapPoint = { id: string; name: string; lat: number; lng: number; tel: string | null; addr: string; kind?: 'pharmacy' | 'station'; group?: string };

// 동 카드(DongFilter)가 고른 동. 지도가 아직 뜨기 전에 골라도 지도가 뜰 때 반영되도록 모듈에 기억해 둔다.
let currentGroup: string | null = null;
export function setMapGroup(g: string | null) {
  currentGroup = g;
  window.dispatchEvent(new Event('map-group'));
}
export function scrollToMap() { document.querySelector('.map-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }

// 약국 핀: 병원 핀과 구별되는 초록 동그라미 '약'
const PHARM_PIN = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><circle cx="14" cy="14" r="12" fill="#1a8f4c" stroke="#fff" stroke-width="2"/><text x="14" y="19" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="sans-serif">약</text></svg>');

// 지하철역 핀: 파란 동그라미 '역'
const STATION_PIN = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34"><circle cx="17" cy="17" r="15" fill="#1f5fd1" stroke="#fff" stroke-width="2"/><text x="17" y="22" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" font-family="sans-serif">역</text></svg>');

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
    let onAddr: ((e: MouseEvent) => void) | null = null;
    let onGroup: (() => void) | null = null;
    loadKakao().then(() => {
      if (cancelled || !ref.current) return;
      const { maps } = window.kakao;
      const map = new maps.Map(ref.current, { center: new maps.LatLng(points[0].lat, points[0].lng), level: 6 });
      map.addControl(new maps.ZoomControl(), maps.ControlPosition.RIGHT);
      const bounds = new maps.LatLngBounds();
      const info = new maps.InfoWindow({ removable: true });
      const markers = new Map<string, { marker: any; p: MapPoint }>();
      const open = (marker: any, p: MapPoint) => {
        info.setContent(`<div style="padding:8px 10px;font-size:13px;line-height:1.5;min-width:180px"><strong>${esc(p.name)}</strong><br>${esc(p.addr)}${p.tel ? `<br>${esc(p.tel)}` : ''}</div>`);
        info.open(map, marker);
      };
      for (const p of points) {
        const pos = new maps.LatLng(p.lat, p.lng);
        bounds.extend(pos);
        const marker = new maps.Marker({ map, position: pos, title: p.name, zIndex: p.kind === 'station' ? 8 : p.kind ? 1 : 5, ...(p.kind === 'pharmacy' ? { image: new maps.MarkerImage(PHARM_PIN, new maps.Size(28, 28), { offset: new maps.Point(14, 14) }) } : p.kind === 'station' ? { image: new maps.MarkerImage(STATION_PIN, new maps.Size(34, 34), { offset: new maps.Point(17, 17) }) } : {}) });
        markers.set(p.id, { marker, p });
        maps.event.addListener(marker, 'click', () => open(marker, p));
      }
      // 표의 주소를 누르면 지도로 올라가 그 병원 핀을 보여 준다
      onAddr = (e: MouseEvent) => {
        const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-map-id]');
        const hit = btn && markers.get(btn.dataset.mapId!);
        if (!hit) return;
        hit.marker.setMap(map);
        ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        map.setLevel(3);
        map.panTo(hit.marker.getPosition());
        open(hit.marker, hit.p);
        hit.marker.setZIndex(10);
      };
      document.addEventListener('click', onAddr);
      if (points.length > 1) map.setBounds(bounds);
      // 동 카드를 누르면 그 동의 핀만 남기고 지도를 그 범위로 맞춘다. 풀면 전체로 돌아간다.
      let shown: string | null = null;
      onGroup = () => {
        if (shown === currentGroup) return;
        shown = currentGroup;
        info.close();
        const b = new maps.LatLngBounds();
        let n = 0;
        for (const { marker, p } of markers.values()) {
          const on = !shown || p.group === shown;
          marker.setMap(on ? map : null);
          if (on) { b.extend(marker.getPosition()); n++; }
        }
        if (n > 1) map.setBounds(b);
        else if (n === 1) { map.setLevel(4); map.setCenter(b.getSouthWest()); }
      };
      window.addEventListener('map-group', onGroup);
      onGroup();
      console.info('[map] 지도 그림', points.length);
    }).catch((e) => { console.warn('[map] 실패', e); setError(String(e?.message ?? e)); });
    return () => { cancelled = true; if (onAddr) document.removeEventListener('click', onAddr); if (onGroup) window.removeEventListener('map-group', onGroup); };
  }, [points]);
  if (!KEY || points.length === 0) return null;
  return (
    <div ref={ref} className="map-box" role="region" aria-label={label}>
      {error && <p className="muted" style={{ padding: 16 }}>지도를 불러오지 못했습니다. 아래 표와 각 기관의 지도 버튼을 이용해 주세요. ({error})</p>}
    </div>
  );
}
