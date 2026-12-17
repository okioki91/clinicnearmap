// 국립중앙의료원 전국 병·의원 찾기 서비스에서 전국 병·의원의 진료시간을 받아,
// 우리 목록(심평원)의 기관과 좌표·이름으로 짝을 지어 data/hours-nmc.json 에 저장한다.
// 심평원 진료시간이 없는 기관만 이 값으로 채운다 (lib/hours.ts). 심평원 값은 건드리지 않는다.
// 사용: DATA_GO_KR_KEY=... node scripts/fetch-nmc-hours.mjs
import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) { console.error('DATA_GO_KR_KEY 환경변수가 필요합니다.'); process.exit(1); }
const BASE = 'https://apis.data.go.kr/B552657/HsptlAsembySearchService/getHsptlMdcncListInfoInqire';
const DEPTS = ['eye', 'dental', 'ortho', 'plastic', 'korean', 'internal', 'peds', 'ent', 'derm'];
const ROWS = 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tag = (xml, t) => xml.match(new RegExp(`<${t}>([^<]*)</${t}>`))?.[1]?.trim() ?? null;
const unesc = (s) => s?.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'") ?? null;

async function page(n) {
  for (let attempt = 1; attempt <= 8; attempt++) {
    try {
      const res = await fetch(`${BASE}?serviceKey=${KEY}&pageNo=${n}&numOfRows=${ROWS}`, { signal: AbortSignal.timeout(120000) });
      const xml = await res.text();
      if (tag(xml, 'resultCode') !== '00') throw new Error(tag(xml, 'resultMsg') ?? tag(xml, 'returnAuthMsg') ?? 'api');
      return { total: Number(tag(xml, 'totalCount')), items: xml.split('<item>').slice(1) };
    } catch (e) {
      if (attempt === 8) throw new Error(`병·의원 목록 ${n}쪽을 받지 못했습니다: ${e.message}`);
      await sleep(3000 * attempt);
    }
  }
}

const hhmm = (s) => (s && /^\d{4}$/.test(s) ? s : null);
const KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'holi'];
function parse(x) {
  const lat = Number(tag(x, 'wgs84Lat')), lon = Number(tag(x, 'wgs84Lon'));
  const days = {};
  KEYS.forEach((d, i) => {
    const s = hhmm(tag(x, `dutyTime${i + 1}s`)), c = hhmm(tag(x, `dutyTime${i + 1}c`));
    // 시작과 끝이 같거나 끝이 시작보다 이르면(자정 넘김 등) 잘못 읽힐 수 있어 넣지 않는다
    if (s && c && Number(c) > Number(s)) days[d] = `${s}-${c}`;
  });
  return { hpid: tag(x, 'hpid'), name: unesc(tag(x, 'dutyName')), tel: tag(x, 'dutyTel1'), lat, lon, days };
}

/** 이름 비교용: 괄호 속, 법인 표기, 공백·기호를 지운다 */
const norm = (s) => String(s ?? '')
  .replace(/\([^)]*\)/g, '')
  .replace(/의료법인|의료재단|재단법인|사단법인|사회복지법인|학교법인|\(의\)|\(재\)|\(사\)/g, '')
  .replace(/[^0-9A-Za-z가-힣]/g, '')
  .toLowerCase();
const digits = (s) => String(s ?? '').replace(/\D/g, '').replace(/^0(?=[2-9])/, '');
const dist = (a, b) => {
  const R = 6371000, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLon = (b.lon - a.lon) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

// 1) 우리 기관 (진료과 파일을 합쳐 id로 중복 제거)
const ours = new Map();
for (const k of DEPTS) {
  const d = JSON.parse(await readFile(`data/${k}.json`, 'utf8'));
  for (const c of d.items) if (!ours.has(c.id) && c.x && c.y) ours.set(c.id, { id: c.id, name: c.name, n: norm(c.name), tel: digits(c.tel), lat: c.y, lon: c.x });
}
const cell = (lat, lon) => `${Math.floor(lat * 500)}:${Math.floor(lon * 500)}`; // 약 200m 칸
const grid = new Map();
for (const o of ours.values()) { const g = cell(o.lat, o.lon); if (!grid.has(g)) grid.set(g, []); grid.get(g).push(o); }
const near = (p) => {
  const a = Math.floor(p.lat * 500), b = Math.floor(p.lon * 500), out = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...(grid.get(`${a + i}:${b + j}`) ?? []));
  return out;
};

// 2) 국립중앙의료원 전국 병·의원
// NMC_CACHE=파일 을 주면 받은 목록을 저장해 두고 다음 실행 때 다시 쓴다 (호출 횟수 절약, 로컬 점검용)
const CACHE = process.env.NMC_CACHE;
let total, nmc;
try { ({ total, nmc } = JSON.parse(await readFile(CACHE, 'utf8'))); console.log('저장해 둔 목록을 씁니다.'); } catch {
  const first = await page(1);
  total = first.total;
  const pages = Math.ceil(total / ROWS);
  const raw = [...first.items];
  for (let n = 2; n <= pages; n++) { raw.push(...(await page(n)).items); if (n % 10 === 0) console.log(`${n}/${pages}쪽`); await sleep(300); }
  nmc = raw.map(parse).filter((p) => p.lat && p.lon && p.hpid);
  if (CACHE) await writeFile(CACHE, JSON.stringify({ total, nmc }));
}
console.log(`국립중앙의료원 ${total}곳 중 좌표 있는 곳 ${nmc.length}곳`);

// 3) 짝짓기: 같은 이름이면 150m 안, 이름이 한쪽에 포함되면 50m 안. 전화만 같은 경우는 다른 기관일 수 있어 짝짓지 않는다. 가장 가까운 한 곳만, 서로 한 번씩만.
const cands = [];
for (const p of nmc) {
  const pn = norm(p.name);
  for (const o of near(p)) {
    const m = dist(p, o);
    const same = pn && pn === o.n;
    const part = pn && o.n && (pn.includes(o.n) || o.n.includes(pn)) && Math.min(pn.length, o.n.length) >= 4;
    if ((same && m <= 150) || (part && m <= 50)) cands.push({ p, o, m, score: same ? 0 : 1 });
  }
}
cands.sort((a, b) => a.score - b.score || a.m - b.m);
// 같은 진료시간 묶음은 한 번만 적고 기관에는 번호만 단다 (파일 크기 절약). 형식: 월|화|수|목|금|토|일|공휴일, 각 'HHMM-HHMM' 또는 빈칸
const usedP = new Set(), usedO = new Set(), items = {}, pairs = [], pats = [], patIdx = new Map();
let withHours = 0;
for (const { p, o } of cands) {
  if (usedP.has(p.hpid) || usedO.has(o.id)) continue;
  usedP.add(p.hpid); usedO.add(o.id);
  if (process.env.NMC_PAIRS && norm(p.name) !== o.n) pairs.push(`${Math.round(dist(p, o))}m\t${o.name}\t${p.name}`);
  if (!KEYS.slice(0, 7).some((d) => p.days[d])) continue;
  withHours++;
  const key = KEYS.map((d) => p.days[d] ?? '').join('|');
  if (!patIdx.has(key)) { patIdx.set(key, pats.length); pats.push(key); }
  items[o.id] = patIdx.get(key);
}
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
await writeFile('data/hours-nmc.json', JSON.stringify({ source: '국립중앙의료원 전국 병·의원 찾기 서비스', fetchedAt: today, total, ours: ours.size, matched: usedO.size, registered: withHours, pats, items }));
console.log(`우리 기관 ${ours.size}곳 중 짝지은 곳 ${usedO.size}곳, 진료시간 있는 곳 ${withHours}곳`);
if (process.env.NMC_PAIRS) await writeFile(process.env.NMC_PAIRS, pairs.join('\n'));
