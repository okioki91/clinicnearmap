// 국립중앙의료원 전국 약국 정보 조회 서비스에서 전국 약국을 받아, 상세 페이지가 있는 기관마다
// 300m 안의 약국을 가까운 순으로 최대 5곳 골라 data/pharmacy-<dept>.json (기관별 [약국 id, 거리]) 으로 저장한다.
// 약국 자체 정보는 여러 기관이 함께 쓰므로 data/pharmacy.json 한 곳에만 둔다.
// 사용: DATA_GO_KR_KEY=... node scripts/fetch-pharmacy.mjs eye dental
import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) { console.error('DATA_GO_KR_KEY 환경변수가 필요합니다.'); process.exit(1); }
const BASE = 'https://apis.data.go.kr/B552657/ErmctInsttInfoInqireService/getParmacyFullDown';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RADIUS = 300, MAX = 5, ROWS = 1000;
const tag = (xml, t) => xml.match(new RegExp(`<${t}>([^<]*)</${t}>`))?.[1]?.trim() ?? null;
const unesc = (s) => s?.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'") ?? null;

async function page(n) {
  for (let attempt = 1; attempt <= 8; attempt++) {
    try {
      const res = await fetch(`${BASE}?serviceKey=${KEY}&pageNo=${n}&numOfRows=${ROWS}`, { signal: AbortSignal.timeout(90000) });
      const xml = await res.text();
      if (tag(xml, 'resultCode') !== '00') throw new Error('api');
      return { total: Number(tag(xml, 'totalCount')), items: xml.split('<item>').slice(1) };
    } catch { if (attempt === 8) throw new Error(`약국 목록 ${n}쪽을 받지 못했습니다.`); await sleep(3000 * attempt); }
  }
}
const hhmm = (s) => (s && /^\d{4}$/.test(s) ? s : null);
function parse(x) {
  const lat = Number(tag(x, 'wgs84Lat')), lon = Number(tag(x, 'wgs84Lon'));
  if (!lat || !lon) return null;
  const days = {};
  ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'holi'].forEach((d, i) => {
    const s = hhmm(tag(x, `dutyTime${i + 1}s`)), c = hhmm(tag(x, `dutyTime${i + 1}c`));
    if (s && c) days[d] = `${s}-${c}`;
  });
  return { id: tag(x, 'hpid'), name: unesc(tag(x, 'dutyName')), addr: unesc(tag(x, 'dutyAddr')), tel: tag(x, 'dutyTel1'), lat, lon, days };
}

const first = await page(1);
const pages = Math.ceil(first.total / ROWS);
const raw = [...first.items];
for (let n = 2; n <= pages; n++) { raw.push(...(await page(n)).items); if (n % 5 === 0) console.log(`${n}/${pages}쪽`); }
const all = raw.map(parse).filter(Boolean);
console.log(`약국 ${all.length}곳 (전체 ${first.total}곳 중 좌표 있음)`);
if (all.length < first.total * 0.8) { console.error('받은 약국 수가 너무 적어 저장하지 않습니다.'); process.exit(1); }

// 약 550m 격자에 담아 가까운 칸만 본다
const cell = (lat, lon) => `${Math.floor(lat / 0.005)}:${Math.floor(lon / 0.005)}`;
const grid = new Map();
for (const p of all) { const k = cell(p.lat, p.lon); grid.has(k) ? grid.get(k).push(p) : grid.set(k, [p]); }
const dist = (aLat, aLon, bLat, bLon) => {
  const R = 6371000, r = Math.PI / 180, dLat = (bLat - aLat) * r, dLon = (bLon - aLon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

const usedNow = new Set();
for (const DEPT of process.argv.slice(2)) {
  const slugs = JSON.parse(await readFile(`data/slugs-${DEPT}.json`, 'utf8'));
  const src = JSON.parse(await readFile(`data/${DEPT}.json`, 'utf8'));
  const items = {};
  let withAny = 0, targets = 0;
  for (const c of src.items) {
    if (!slugs[c.id] || !c.x || !c.y) continue;
    targets++;
    const cy = Math.floor(c.y / 0.005), cx = Math.floor(c.x / 0.005), near = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of grid.get(`${cy + i}:${cx + j}`) ?? []) {
      const d = dist(c.y, c.x, p.lat, p.lon);
      if (d <= RADIUS) near.push({ p, d: Math.round(d) });
    }
    near.sort((a, b) => a.d - b.d || a.p.name.localeCompare(b.p.name, 'ko'));
    items[c.id] = { total: near.length, list: near.slice(0, MAX).map((x) => { usedNow.add(x.p.id); return [x.p.id, x.d]; }) };
    if (near.length) withAny++;
  }
  await writeFile(`data/pharmacy-${DEPT}.json`, JSON.stringify({ fetchedAt: today, targets, items }));
  console.log(`${DEPT}: 기관 ${targets}곳 중 ${withAny}곳에 ${RADIUS}m 안 약국 있음`);
}

// 이번에 받지 않은 진료과의 기관이 가리키는 약국도 남겨 둔다
const SHARED = 'data/pharmacy.json';
const prevShared = await readFile(SHARED, 'utf8').then(JSON.parse).catch(() => ({ ph: {} }));
const byId = new Map(all.map((p) => [p.id, p]));
const ph = {};
for (const DEPT of ['eye', 'dental', 'ortho', 'plastic', 'korean', 'internal', 'peds', 'ent', 'derm']) {
  const d = await readFile(`data/pharmacy-${DEPT}.json`, 'utf8').then(JSON.parse).catch(() => ({ items: {} }));
  for (const v of Object.values(d.items)) for (const [id] of v.list) {
    const p = byId.get(id);
    if (p) ph[id] = { n: p.name, a: p.addr, t: p.tel, h: p.days, y: +p.lat.toFixed(6), x: +p.lon.toFixed(6) };
    else if (prevShared.ph[id]) ph[id] = prevShared.ph[id];
  }
}
const sorted = Object.fromEntries(Object.keys(ph).sort().map((k) => [k, ph[k]]));
await writeFile(SHARED, JSON.stringify({ source: '국립중앙의료원 전국 약국 정보 조회 서비스', fetchedAt: today, radius: RADIUS, pharmacies: all.length, ph: sorted }));
console.log(`약국 정보 ${Object.keys(sorted).length}곳 저장`);
