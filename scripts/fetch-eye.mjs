// 심평원 병원정보서비스에서 안과(진료과목 코드 12)가 등록된 의료기관 전체를 받아 data/eye.json 으로 저장한다.
// 사용: DATA_GO_KR_KEY=... node scripts/fetch-eye.mjs
import { writeFile } from 'node:fs/promises';

const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) { console.error('DATA_GO_KR_KEY 환경변수가 필요합니다.'); process.exit(1); }

const BASE = 'https://apis.data.go.kr/B551182/hospInfoServicev2/getHospBasisList';
const ROWS = 500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getPage(pageNo) {
  const url = `${BASE}?serviceKey=${KEY}&_type=json&dgsbjtCd=12&numOfRows=${ROWS}&pageNo=${pageNo}`;
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const res = await fetch(url);
      const text = await res.text();
      const json = JSON.parse(text);
      const header = json.response?.header;
      if (header?.resultCode !== '00') throw new Error(`API 오류: ${text.slice(0, 200)}`);
      return json.response.body;
    } catch (e) {
      console.warn(`page ${pageNo} 시도 ${attempt} 실패: ${e.message}`);
      await sleep(2000 * attempt);
    }
  }
  throw new Error(`page ${pageNo} 를 받지 못했습니다.`);
}

const first = await getPage(1);
const total = first.totalCount;
const pages = Math.ceil(total / ROWS);
const raw = [].concat(first.items?.item ?? []);
for (let p = 2; p <= pages; p++) {
  const body = await getPage(p);
  raw.push(...[].concat(body.items?.item ?? []));
  await sleep(300);
}

const num = (v) => (v === undefined || v === null || v === '' ? null : Number(v));
const items = raw.map((h) => ({
  id: h.ykiho,
  name: h.yadmNm,
  type: h.clCdNm,
  typeCode: String(h.clCd),
  sidoCode: String(h.sidoCd),
  sido: h.sidoCdNm,
  sgguCode: String(h.sgguCd),
  sggu: h.sgguCdNm,
  dong: h.emdongNm ?? null,
  addr: h.addr,
  tel: h.telno ?? null,
  url: h.hospUrl && h.hospUrl !== 'http://' ? h.hospUrl : null,
  opened: h.estbDd ? String(h.estbDd) : null,
  doctors: num(h.drTotCnt),
  x: num(h.XPos),
  y: num(h.YPos),
})).sort((a, b) => a.name.localeCompare(b.name, 'ko'));

if (items.length < total * 0.98) throw new Error(`받은 건수(${items.length})가 전체(${total})보다 너무 적습니다.`);

const out = { source: '건강보험심사평가원 병원정보서비스 (data.go.kr 15001698)', fetchedAt: new Date().toISOString().slice(0, 10), total: items.length, items };
await writeFile(new URL('../data/eye.json', import.meta.url), JSON.stringify(out));
console.log(`안과 진료과목 등록 기관 ${items.length}곳 저장 (API totalCount ${total})`);
