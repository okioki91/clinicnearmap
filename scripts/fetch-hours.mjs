// 심평원 의료기관별상세정보서비스(getDtlInfo2.8)에서 진료시간을 받아 data/hours.json 으로 저장한다.
// 대상: 진료과 데이터의 주력 의원(안과의원·치과의원)과 병원급. 기관이 진료시간을 등록하지 않았으면 빈 값이 온다.
// 기관이 많으면 한 번에 다 못 받으므로, 시간 예산 안에서 cursor 위치부터 이어서 받고 다음 실행 때 이어 간다.
// 사용: DATA_GO_KR_KEY=... node scripts/fetch-hours.mjs eye|dental|ortho|plastic|korean|internal|peds|ent|derm
import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) { console.error('DATA_GO_KR_KEY 환경변수가 필요합니다.'); process.exit(1); }
const URL_ = 'https://apis.data.go.kr/B551182/MadmDtlInfoService2.8/getDtlInfo2.8';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

async function get(ykiho) {
  const url = `${URL_}?serviceKey=${KEY}&_type=json&ykiho=${encodeURIComponent(ykiho)}`;
  for (let attempt = 1; attempt <= 8; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(45000) });
      const json = JSON.parse(await res.text());
      if (String(json.response?.header?.resultCode) !== '00') throw new Error('api');
      const it = json.response.body.items?.item;
      return { item: Array.isArray(it) ? it[0] : it ?? null };
    } catch {
      if (attempt === 8) return null;
      await sleep(1500 * attempt);
    }
  }
}

const hhmm = (v) => {
  if (v === undefined || v === null || v === '') return null;
  const s = String(v).replace(/\D/g, '').padStart(4, '0');
  return s.length === 4 ? s : null;
};
/** 종료가 시작보다 이르면 12시간제로 적은 것(예: 0930~0550)으로 보고 12시간을 더한다 */
function span(start, end) {
  const s = hhmm(start), e0 = hhmm(end);
  if (!s || !e0 || s === '0000' && e0 === '0000') return null;
  let e = Number(e0);
  if (e <= Number(s) && e + 1200 > Number(s) && e + 1200 <= 2400) e += 1200;
  if (e <= Number(s) || e > 2400) return null;
  return `${s}-${String(e).padStart(4, '0')}`;
}

function compact(it) {
  if (!it) return null;
  const days = {};
  for (const d of DAYS) { const v = span(it[`trmt${d}Start`], it[`trmt${d}End`]); if (v) days[d.toLowerCase()] = v; }
  const out = { days };
  if (it.lunchWeek) out.lunch = String(it.lunchWeek);
  if (it.noTrmtSun) out.sun = String(it.noTrmtSun);
  if (it.noTrmtHoli) out.holi = String(it.noTrmtHoli);
  if (it.rcvWeek) out.rcvWeek = String(it.rcvWeek);
  if (it.rcvSat) out.rcvSat = String(it.rcvSat);
  if (it.lunchSat) out.lunchSat = String(it.lunchSat);
  // 교통·주차·응급 (같은 응답에 함께 온다)
  if (it.plcNm) out.near = { name: String(it.plcNm), dir: it.plcDir ? String(it.plcDir) : null, dist: it.plcDist ? String(it.plcDist) : null };
  if (it.parkQty !== undefined && it.parkQty !== '') out.park = { qty: Number(it.parkQty), paid: it.parkXpnsYn === 'Y', note: it.parkEtc ? String(it.parkEtc) : null };
  if (it.emyDayYn === 'Y' || it.emyNgtYn === 'Y') out.emy = { day: it.emyDayYn === 'Y', night: it.emyNgtYn === 'Y' };
  return Object.keys(days).length || out.lunch || out.rcvWeek || out.near || out.park ? out : null;
}

const DEPT = process.argv[2] ?? 'eye';
const OUT = DEPT === 'eye' ? 'data/hours.json' : `data/hours-${DEPT}.json`;
const isTarget = {
  eye: (c) => (c.type === '의원' && c.name.includes('안과')) || ['상급종합', '종합병원', '병원'].includes(c.type),
  dental: (c) => ['치과의원', '치과병원', '상급종합', '종합병원', '병원'].includes(c.type),
  ortho: (c) => (c.type === '의원' && c.name.includes('정형외과')) || ['상급종합', '종합병원', '병원'].includes(c.type),
  plastic: (c) => (c.type === '의원' && c.name.includes('성형외과')) || ['상급종합', '종합병원', '병원'].includes(c.type),
  korean: (c) => ['한의원', '한방병원'].includes(c.type),
  internal: (c) => (c.type === '의원' && c.name.includes('내과')) || ['상급종합', '종합병원', '병원'].includes(c.type),
  peds: (c) => (c.type === '의원' && (c.name.includes('소아청소년과') || c.name.includes('소아과'))) || ['상급종합', '종합병원', '병원'].includes(c.type),
  ent: (c) => (c.type === '의원' && c.name.includes('이비인후과')) || ['상급종합', '종합병원', '병원'].includes(c.type),
  derm: (c) => (c.type === '의원' && c.name.includes('피부과')) || ['상급종합', '종합병원', '병원'].includes(c.type),
}[DEPT];
if (!isTarget) { console.error('진료과를 지정하세요: eye, dental, ortho, plastic, korean, internal, peds, ent, derm'); process.exit(1); }
const src = JSON.parse(await readFile(`data/${DEPT}.json`, 'utf8'));
const all = src.items.filter(isTarget).sort((a, b) => a.id.localeCompare(b.id));
const prev = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => null);
const start = (prev?.cursor ?? 0) % Math.max(all.length, 1);
const targets = [...all.slice(start), ...all.slice(0, start)]; // 지난번에 멈춘 곳부터
const BUDGET_MS = Number(process.env.TIME_BUDGET_MIN ?? 320) * 60e3;
const started = Date.now();
const items = {}; const failed = []; const skipped = []; const noneIds = []; let none = 0; let next = 0;

async function worker() {
  while (next < targets.length) {
    const c = targets[next++];
    if (Date.now() - started > BUDGET_MS) { skipped.push(c.id); continue; }
    const r = await get(c.id);
    if (!r) { failed.push(c.id); continue; }
    const h = compact(r.item);
    if (h) items[c.id] = h; else { none++; noneIds.push(c.id); }
    if (next % 50 === 0) console.log(`${next}/${targets.length} (등록 ${Object.keys(items).length}, 미등록 ${none}, 실패 ${failed.length})`);
  }
}
await Promise.all(Array.from({ length: Number(process.env.WORKERS ?? 4) }, worker));
for (const id of [...failed, ...skipped]) if (prev?.items?.[id]) items[id] = prev.items[id];
const done = targets.length - skipped.length;
const cursor = (start + done) % Math.max(all.length, 1);
const valid = new Set(all.map((c) => c.id));
for (const id of Object.keys(items)) if (!valid.has(id)) delete items[id];
if (done > 0 && failed.length > done * 0.1) throw new Error(`실패가 너무 많습니다 (${failed.length}/${targets.length})`);

const fetchedAt = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
// 변경 이력: 지난번과 진료시간이 달라진 기관을 날짜와 함께 남긴다
const changes = prev?.changes ?? [];
const dayStr = (h) => (h?.days ? Object.entries(h.days).sort().map(([k, v]) => `${k} ${v}`).join(', ') : '');
for (const [id, h] of Object.entries(items)) {
  const before = prev?.items?.[id];
  if (before && dayStr(before) && dayStr(before) !== dayStr(h)) changes.push({ id, date: fetchedAt, field: 'hours', from: dayStr(before), to: dayStr(h) });
}
const checked = new Set([...(prev?.checkedIds ?? []), ...Object.keys(items), ...noneIds].filter((id) => valid.has(id)));
await writeFile(OUT, JSON.stringify({
  source: '건강보험심사평가원 의료기관별상세정보서비스', fetchedAt,
  targets: all.length, checked: checked.size, registered: Object.keys(items).length, failed: failed.length, skipped: skipped.length, cursor,
  items, checkedIds: [...checked], changes,
}) + '\n');
console.log(`저장: 대상 ${targets.length}곳, 진료시간 등록 ${Object.keys(items).length}곳, 미등록 ${none}곳, 실패 ${failed.length}곳, 건너뜀 ${skipped.length}곳`);
