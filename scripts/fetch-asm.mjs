// 심평원 병원평가정보서비스에서 전국 기관의 평가항목별 등급을 받아, 상세 페이지가 있는 기관 것만
// data/asm-<dept>.json 으로 저장한다. 항목 번호와 이름은 공식 활용가이드(2025-02-19판)를 따른다 (lib/clinic.ts ASM_ITEMS).
// 사용: DATA_GO_KR_KEY=... node scripts/fetch-asm.mjs eye dental
import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) { console.error('DATA_GO_KR_KEY 환경변수가 필요합니다.'); process.exit(1); }
const BASE = 'https://apis.data.go.kr/B551182/hospAsmInfoService1/getHospAsmInfo1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROWS = 1000;

async function page(n) {
  for (let attempt = 1; attempt <= 8; attempt++) {
    try {
      const res = await fetch(`${BASE}?serviceKey=${KEY}&_type=json&pageNo=${n}&numOfRows=${ROWS}`, { signal: AbortSignal.timeout(120000) });
      const json = JSON.parse(await res.text());
      if (String(json.response?.header?.resultCode) !== '00') throw new Error('api');
      return { total: Number(json.response.body.totalCount), items: [].concat(json.response.body.items?.item ?? []) };
    } catch { if (attempt === 8) throw new Error(`평가 목록 ${n}쪽을 받지 못했습니다.`); await sleep(3000 * attempt); }
  }
}
const first = await page(1);
const pages = Math.ceil(first.total / ROWS);
const rows = [...first.items];
for (let n = 2; n <= pages; n++) { rows.push(...(await page(n)).items); if (n % 5 === 0) console.log(`${n}/${pages}쪽`); }
console.log(`평가 대상 기관 ${rows.length}곳 (전체 ${first.total}곳)`);
if (rows.length < first.total * 0.95) { console.error('받은 수가 모자라 저장하지 않습니다.'); process.exit(1); }

const byId = new Map();
for (const r of rows) {
  const g = {};
  for (const [k, v] of Object.entries(r)) { const m = k.match(/^asmGrd(\d{2})$/); if (m && v !== '' && v != null) g[m[1]] = typeof v === 'number' ? v : /^\d+$/.test(String(v).trim()) ? Number(v) : String(v).trim(); }
  if (Object.keys(g).length) byId.set(r.ykiho, g);
}
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
for (const DEPT of process.argv.slice(2)) {
  const slugs = JSON.parse(await readFile(`data/slugs-${DEPT}.json`, 'utf8'));
  const items = {};
  for (const id of Object.keys(slugs)) if (byId.has(id)) items[id] = byId.get(id);
  await writeFile(`data/asm-${DEPT}.json`, JSON.stringify({ source: '건강보험심사평가원 병원평가정보서비스', fetchedAt: today, targets: Object.keys(slugs).length, items }));
  console.log(`${DEPT}: 기관 ${Object.keys(slugs).length}곳 중 ${Object.keys(items).length}곳에 평가 등급 있음`);
}
