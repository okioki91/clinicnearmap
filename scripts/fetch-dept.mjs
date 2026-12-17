// 심평원 병원정보서비스에서 진료과별 의료기관을 받아 data/<dept>.json 으로 저장한다.
// 사용: DATA_GO_KR_KEY=... node scripts/fetch-dept.mjs dental
import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) { console.error('DATA_GO_KR_KEY 환경변수가 필요합니다.'); process.exit(1); }
const DEPTS = {
  eye: [{ dgsbjtCd: '12' }],                                   // 안과 진료과목
  dental: [{ clCd: '51' }, { clCd: '41' }, { dgsbjtCd: '49' }], // 치과의원, 치과병원, 치과 진료과목(병원급 등)
  ortho: [{ dgsbjtCd: '05' }],                                  // 정형외과 진료과목
  plastic: [{ dgsbjtCd: '08' }],                                // 성형외과 진료과목
  korean: [{ clCd: '93' }, { clCd: '92' }],                     // 한의원, 한방병원
  internal: [{ dgsbjtCd: '01' }],                                   // 내과 진료과목
  peds: [{ dgsbjtCd: '11' }],                                       // 소아청소년과 진료과목
  ent: [{ dgsbjtCd: '13' }],                                        // 이비인후과 진료과목
  derm: [{ dgsbjtCd: '14' }],                                       // 피부과 진료과목
};
const dept = process.argv[2];
if (!DEPTS[dept]) { console.error(`진료과를 지정하세요: ${Object.keys(DEPTS).join(', ')}`); process.exit(1); }

const BASE = 'https://apis.data.go.kr/B551182/hospInfoServicev2/getHospBasisList';
const ROWS = 500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// PAGE_CACHE 폴더를 주면 받은 쪽을 저장해 두고, 중간에 끊겨 다시 돌릴 때 그 쪽은 건너뛴다 (심평원 서버가 자주 끊길 때 손으로 돌리는 용도)
const CACHE = process.env.PAGE_CACHE;
const cacheFile = (q, pageNo) => `${CACHE}/${dept}-${Object.entries(q).flat().join('-')}-${pageNo}.json`;
async function getPage(q, pageNo) {
  if (CACHE) { const hit = await readFile(cacheFile(q, pageNo), 'utf8').then(JSON.parse).catch(() => null); if (hit) return hit; }
  const body = await fetchPage(q, pageNo);
  if (CACHE) await writeFile(cacheFile(q, pageNo), JSON.stringify(body));
  return body;
}
async function fetchPage(q, pageNo) {
  const qs = new URLSearchParams({ _type: 'json', numOfRows: String(ROWS), pageNo: String(pageNo), ...q }).toString();
  const url = `${BASE}?serviceKey=${KEY}&${qs}`;
  for (let attempt = 1; attempt <= 8; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
      const text = await res.text();
      const json = JSON.parse(text);
      if (String(json.response?.header?.resultCode) !== '00') throw new Error(`API 오류: ${text.slice(0, 160)}`);
      return json.response.body;
    } catch (e) {
      console.warn(`${JSON.stringify(q)} page ${pageNo} 시도 ${attempt} 실패: ${e.message}`);
      await sleep(2000 * attempt);
    }
  }
  throw new Error(`${JSON.stringify(q)} page ${pageNo} 를 받지 못했습니다.`);
}

const byId = new Map();
for (const q of DEPTS[dept]) {
  const first = await getPage(q, 1);
  const total = first.totalCount;
  const raw = [].concat(first.items?.item ?? []);
  for (let p = 2; p <= Math.ceil(total / ROWS); p++) {
    raw.push(...[].concat((await getPage(q, p)).items?.item ?? []));
    await sleep(300);
  }
  if (raw.length < total * 0.98) throw new Error(`${JSON.stringify(q)}: 받은 건수(${raw.length})가 전체(${total})보다 너무 적습니다.`);
  for (const h of raw) byId.set(h.ykiho, h);
  console.log(`${JSON.stringify(q)}: ${raw.length}/${total}`);
}

const num = (v) => (v === undefined || v === null || v === '' ? null : Number(v));
const items = [...byId.values()].map((h) => ({
  id: h.ykiho, name: h.yadmNm, type: h.clCdNm, typeCode: String(h.clCd),
  sidoCode: String(h.sidoCd), sido: h.sidoCdNm, sgguCode: String(h.sgguCd), sggu: h.sgguCdNm,
  dong: h.emdongNm ?? null, addr: h.addr, tel: h.telno ?? null,
  url: h.hospUrl && h.hospUrl !== 'http://' ? h.hospUrl : null,
  opened: h.estbDd ? String(h.estbDd) : null, doctors: num(h.drTotCnt), x: num(h.XPos), y: num(h.YPos),
})).sort((a, b) => a.name.localeCompare(b.name, 'ko'));

const fetchedAt = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
// 변경 이력: 지난 데이터와 비교해 이름·주소·전화·의사 수·종별이 바뀐 기관, 새로 생기거나 사라진 기관을 남긴다
const prevData = await readFile(new URL(`../data/${dept}.json`, import.meta.url), 'utf8').then(JSON.parse).catch(() => null);
if (prevData?.items?.length) {
  const logUrl = new URL(`../data/changes-${dept}.json`, import.meta.url);
  const log = await readFile(logUrl, 'utf8').then(JSON.parse).catch(() => ({ items: [] }));
  const before = new Map(prevData.items.map((c) => [c.id, c]));
  const now = new Map(items.map((c) => [c.id, c]));
  const FIELDS = { name: '기관명', addr: '주소', tel: '전화', doctors: '의사 수', type: '종별' };
  for (const c of items) {
    const b = before.get(c.id);
    if (!b) { log.items.push({ id: c.id, name: c.name, date: fetchedAt, field: '신규', from: null, to: '목록에 새로 등록' }); continue; }
    for (const [f, label] of Object.entries(FIELDS)) if ((b[f] ?? null) !== (c[f] ?? null)) log.items.push({ id: c.id, name: c.name, date: fetchedAt, field: label, from: b[f] ?? null, to: c[f] ?? null });
  }
  for (const b of prevData.items) if (!now.has(b.id)) log.items.push({ id: b.id, name: b.name, date: fetchedAt, field: '삭제', from: '목록에서 빠짐', to: null });
  await writeFile(logUrl, JSON.stringify(log) + '\n');
}
await writeFile(new URL(`../data/${dept}.json`, import.meta.url), JSON.stringify({ source: '건강보험심사평가원 병원정보서비스 (data.go.kr 15001698)', fetchedAt, total: items.length, items }));
console.log(`${dept}: ${items.length}곳 저장`);
