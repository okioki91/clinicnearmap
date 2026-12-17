// 심평원 병원진료정보조회서비스에서 의원의 다빈도 질병 5개만 따로 받아 data/top5-<dept>.json 으로 저장한다.
// 상세정보 갱신(fetch-detail.mjs)도 같은 값을 받지만 병원급부터 순환하느라 의원까지 오래 걸려, 새 진료과를 열 때 이것으로 먼저 채운다.
// 이미 받은 기관은 건너뛰므로 중간에 끊겨도 다시 실행하면 이어서 받는다.
// 사용: DATA_GO_KR_KEY=... node scripts/fetch-top5.mjs ortho
import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) { console.error('DATA_GO_KR_KEY 환경변수가 필요합니다.'); process.exit(1); }
const URL5 = 'https://apis.data.go.kr/B551182/hospDiagInfoService1/getClinicTop5List1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEPT = process.argv[2];
const word = { eye: '안과', ortho: '정형외과', plastic: '성형외과', internal: '내과', peds: '소아', ent: '이비인후과', derm: '피부과' }[DEPT];
if (!word) { console.error('진료과를 지정하세요: eye, ortho, plastic (치과·한의원은 심평원이 이 자료를 제공하지 않습니다)'); process.exit(1); }

async function call(ykiho) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch(`${URL5}?serviceKey=${KEY}&_type=json&numOfRows=10&ykiho=${encodeURIComponent(ykiho)}`, { signal: AbortSignal.timeout(40000) });
      const json = JSON.parse(await res.text());
      if (String(json.response?.header?.resultCode) !== '00') throw new Error('api');
      return [].concat(json.response.body.items?.item ?? []);
    } catch { if (attempt < 5) await sleep(1000 * attempt); }
  }
  return null;
}

const OUT = `data/top5-${DEPT}.json`;
const src = JSON.parse(await readFile(`data/${DEPT}.json`, 'utf8'));
const detail = JSON.parse(await readFile(`data/detail-${DEPT}.json`, 'utf8'));
const prev = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => null);
const all = src.items.filter((c) => c.type === '의원' && c.name.includes(word));
const valid = new Set(all.map((c) => c.id));
const items = Object.fromEntries(Object.entries(prev?.items ?? {}).filter(([id]) => valid.has(id)));
const none = new Set((prev?.none ?? []).filter((id) => valid.has(id)));
const todo = all.filter((c) => !items[c.id] && !none.has(c.id) && !detail.items?.[c.id]?.top);
const BUDGET_MS = Number(process.env.TIME_BUDGET_MIN ?? 300) * 60e3;
const started = Date.now();
let next = 0; let failed = 0; let done = 0;
const save = () => writeFile(OUT, JSON.stringify({
  source: '건강보험심사평가원 병원진료정보조회서비스', fetchedAt: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10),
  targets: all.length, items, none: [...none],
}) + '\n');

async function worker() {
  while (next < todo.length && Date.now() - started < BUDGET_MS) {
    const c = todo[next++];
    const rows = await call(c.id);
    if (!rows) { failed++; continue; }
    const t = rows[0];
    const names = t ? [1, 2, 3, 4, 5].map((i) => t[`mfrnIntrsIlnsCdNm${i}`]).filter(Boolean).map((x) => String(x).trim()) : [];
    if (names.length) items[c.id] = { ym: String(t.crtrYm ?? ''), subj: t.shwSbjtCdNm ? String(t.shwSbjtCdNm) : null, list: names };
    else none.add(c.id);
    if (++done % 100 === 0) { await save(); console.log(`${done}/${todo.length} (자료 있음 ${Object.keys(items).length}, 없음 ${none.size}, 실패 ${failed})`); }
  }
}
await Promise.all(Array.from({ length: Number(process.env.WORKERS ?? 8) }, worker));
await save();
console.log(`저장: 의원 ${all.length}곳 중 남은 ${todo.length}곳에서 이번에 ${done}곳 확인, 자료 있음 누적 ${Object.keys(items).length}곳, 없음 ${none.size}곳, 실패 ${failed}곳`);
// 자동 갱신(refresh-top5.yml)이 더 돌릴지 정할 때 읽는 줄
console.log(`REMAINING=${todo.length - done} DONE=${done}`);
