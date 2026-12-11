// 심평원 의료기관별상세정보서비스(getDtlInfo2.8)에서 진료시간을 받아 data/hours.json 으로 저장한다.
// 대상: data/eye.json 의 안과의원과 병원급. 기관이 진료시간을 등록하지 않았으면 빈 값이 온다.
// 사용: DATA_GO_KR_KEY=... node scripts/fetch-hours.mjs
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
  return Object.keys(days).length || out.lunch || out.rcvWeek ? out : null;
}

const eye = JSON.parse(await readFile('data/eye.json', 'utf8'));
const targets = eye.items.filter((c) => (c.type === '의원' && c.name.includes('안과')) || ['상급종합', '종합병원', '병원'].includes(c.type));
const prev = await readFile('data/hours.json', 'utf8').then(JSON.parse).catch(() => null);
const BUDGET_MS = Number(process.env.TIME_BUDGET_MIN ?? 320) * 60e3;
const started = Date.now();
const items = {}; const failed = []; const skipped = []; let none = 0; let next = 0;

async function worker() {
  while (next < targets.length) {
    const c = targets[next++];
    if (Date.now() - started > BUDGET_MS) { skipped.push(c.id); continue; }
    const r = await get(c.id);
    if (!r) { failed.push(c.id); continue; }
    const h = compact(r.item);
    if (h) items[c.id] = h; else none++;
    if (next % 50 === 0) console.log(`${next}/${targets.length} (등록 ${Object.keys(items).length}, 미등록 ${none}, 실패 ${failed.length})`);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
for (const id of [...failed, ...skipped]) if (prev?.items?.[id]) items[id] = prev.items[id];
if (failed.length > (targets.length - skipped.length) * 0.1) throw new Error(`실패가 너무 많습니다 (${failed.length}/${targets.length})`);

const fetchedAt = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
await writeFile('data/hours.json', JSON.stringify({
  source: '건강보험심사평가원 의료기관별상세정보서비스', fetchedAt,
  targets: targets.length, registered: Object.keys(items).length, failed: failed.length, skipped: skipped.length, items,
}) + '\n');
console.log(`저장: 대상 ${targets.length}곳, 진료시간 등록 ${Object.keys(items).length}곳, 미등록 ${none}곳, 실패 ${failed.length}곳, 건너뜀 ${skipped.length}곳`);
