// 심평원 의료기관별상세정보서비스에서 진료과목, 전문의 수, 시설, 의료장비, 전문병원 지정을 받아 data/detail-<dept>.json 으로 저장한다.
// 기관마다 4~6번 호출하므로 한 번에 다 못 받는다. 시간 예산 안에서 cursor 위치부터 이어서 받는다.
// 사용: DATA_GO_KR_KEY=... node scripts/fetch-detail.mjs eye
import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) { console.error('DATA_GO_KR_KEY 환경변수가 필요합니다.'); process.exit(1); }
const BASE = 'https://apis.data.go.kr/B551182/MadmDtlInfoService2.8';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HOSP = ['상급종합', '종합병원', '병원', '치과병원'];
const HOSP_ALL = [...HOSP, '한방병원']; // 전문병원 지정을 물어볼 병원급

const TOP5 = 'https://apis.data.go.kr/B551182/hospDiagInfoService1/getClinicTop5List1'; // 병원진료정보조회서비스: 의원의 다빈도 질병 5개
async function call(op, ykiho) {
  const url = `${op === 'top5' ? TOP5 : `${BASE}/${op}`}?serviceKey=${KEY}&_type=json&numOfRows=100&ykiho=${encodeURIComponent(ykiho)}`;
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(45000) });
      const json = JSON.parse(await res.text());
      if (String(json.response?.header?.resultCode) !== '00') throw new Error('api');
      return [].concat(json.response.body.items?.item ?? []);
    } catch {
      if (attempt === 6) return null;
      await sleep(1500 * attempt);
    }
  }
}

const DEPT = process.argv[2] ?? 'eye';
const isTarget = {
  eye: (c) => (c.type === '의원' && c.name.includes('안과')) || HOSP.includes(c.type),
  dental: (c) => ['치과의원', ...HOSP].includes(c.type),
  ortho: (c) => (c.type === '의원' && c.name.includes('정형외과')) || ['상급종합', '종합병원', '병원'].includes(c.type),
  plastic: (c) => (c.type === '의원' && c.name.includes('성형외과')) || ['상급종합', '종합병원', '병원'].includes(c.type),
  korean: (c) => ['한의원', '한방병원'].includes(c.type),
  internal: (c) => (c.type === '의원' && c.name.includes('내과')) || ['상급종합', '종합병원', '병원'].includes(c.type),
  peds: (c) => (c.type === '의원' && (c.name.includes('소아청소년과') || c.name.includes('소아과'))) || ['상급종합', '종합병원', '병원'].includes(c.type),
  ent: (c) => (c.type === '의원' && c.name.includes('이비인후과')) || ['상급종합', '종합병원', '병원'].includes(c.type),
  derm: (c) => (c.type === '의원' && c.name.includes('피부과')) || ['상급종합', '종합병원', '병원'].includes(c.type),
}[DEPT];
if (!isTarget) { console.error('진료과를 지정하세요: eye, dental, ortho, plastic, korean, internal, peds, ent, derm'); process.exit(1); }
const OUT = `data/detail-${DEPT}.json`;
const src = JSON.parse(await readFile(`data/${DEPT}.json`, 'utf8'));
// 병원급을 먼저 받는다 (정보가 많고 수가 적다)
const all = src.items.filter(isTarget).sort((a, b) => (HOSP_ALL.includes(b.type) - HOSP_ALL.includes(a.type)) || a.id.localeCompare(b.id));
const prev = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => null);
const start = (prev?.cursor ?? 0) % Math.max(all.length, 1);
const targets = [...all.slice(start), ...all.slice(0, start)];
const BUDGET_MS = Number(process.env.TIME_BUDGET_MIN ?? 320) * 60e3;
const started = Date.now();
const items = { ...(prev?.items ?? {}) }; const checkedNow = []; let failed = 0; let skipped = 0; let next = 0;

async function worker() {
  while (next < targets.length) {
    const c = targets[next++];
    if (Date.now() - started > BUDGET_MS) { skipped++; continue; }
    const isHosp = HOSP_ALL.includes(c.type);
    const [dgs, sdr, fac, eq, spcl, top] = await Promise.all([
      call('getDgsbjtInfo2.8', c.id), call('getSpcSbjtSdrInfo2.8', c.id), call('getEqpInfo2.8', c.id), call('getMedOftInfo2.8', c.id),
      isHosp ? call('getSpclHospAsgFldList2.8', c.id) : Promise.resolve([]),
      c.type === '의원' ? call('top5', c.id) : Promise.resolve([]),
    ]);
    if (!dgs || !sdr || !fac || !eq || !spcl || !top) { failed++; continue; }
    const f = fac[0] ?? {};
    const n = (v) => Number(v ?? 0) || 0;
    const out = {};
    // 진료과목: 심평원 코드 순서 그대로 (기관이 신고한 과목 목록)
    const g = [...new Set(dgs.map((x) => String(x.dgsbjtCdNm ?? '').trim()).filter(Boolean))];
    if (g.length) out.dgs = g;
    const s = sdr.map((x) => ({ n: String(x.dgsbjtCdNm), c: n(x.dtlSdrCnt) })).filter((x) => x.c > 0).sort((a, b) => b.c - a.c);
    if (s.length) out.sdr = s;
    const beds = n(f.hghrSickbdCnt) + n(f.stdSickbdCnt);
    const facOut = { beds, hi: n(f.hghrSickbdCnt), std: n(f.stdSickbdCnt), op: n(f.soprmCnt), er: n(f.emymCnt), icu: n(f.aduChldSprmCnt) + n(f.chldSprmCnt) + n(f.nbySprmCnt), org: f.orgTyCdNm ? String(f.orgTyCdNm) : null, zip: f.postNo ? String(f.postNo) : null };
    if (beds || facOut.op || facOut.er || facOut.org) out.fac = facOut;
    const e = eq.map((x) => ({ n: String(x.oftCdNm), c: n(x.oftCnt) })).filter((x) => x.c > 0).sort((a, b) => a.n.localeCompare(b.n, 'ko'));
    if (e.length) out.eq = e;
    const sp = spcl.map((x) => String(x.srchCdNm)).filter(Boolean);
    if (sp.length) out.spcl = sp;
    const t = top[0];
    const names = t ? [1, 2, 3, 4, 5].map((i) => t[`mfrnIntrsIlnsCdNm${i}`]).filter(Boolean).map((x) => String(x).trim()) : [];
    if (names.length) out.top = { ym: String(t.crtrYm ?? ''), subj: t.shwSbjtCdNm ? String(t.shwSbjtCdNm) : null, list: names };
    if (Object.keys(out).length) items[c.id] = out; else delete items[c.id];
    checkedNow.push(c.id);
    if (next % 50 === 0) console.log(`${next}/${targets.length} (정보 있음 ${Object.keys(items).length}, 실패 ${failed})`);
  }
}
await Promise.all(Array.from({ length: Number(process.env.WORKERS ?? 3) }, worker));
const done = targets.length - skipped;
if (done > 0 && failed > done * 0.15) throw new Error(`실패가 너무 많습니다 (${failed}/${done})`);
const valid = new Set(all.map((c) => c.id));
for (const id of Object.keys(items)) if (!valid.has(id)) delete items[id];
const checked = new Set([...(prev?.checkedIds ?? []), ...checkedNow].filter((id) => valid.has(id)));
const fetchedAt = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
await writeFile(OUT, JSON.stringify({
  source: '건강보험심사평가원 의료기관별상세정보서비스', fetchedAt,
  targets: all.length, checked: checked.size, cursor: (start + done) % Math.max(all.length, 1), items, checkedIds: [...checked],
}) + '\n');
console.log(`저장: 대상 ${all.length}곳 중 이번에 ${checkedNow.length}곳 확인 (누적 ${checked.size}곳), 정보 있음 ${Object.keys(items).length}곳, 실패 ${failed}곳`);
