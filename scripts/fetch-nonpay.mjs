// 심평원 비급여진료비정보조회서비스에서 안과 관련 비급여 가격을 받아 data/nonpay.json 으로 저장한다.
// 대상: 진료과 데이터의 병원급(상급종합·종합병원·병원, 치과는 치과병원 포함). 2026년 현재 이 API에는 의원급 가격이 없다.
// 사용: DATA_GO_KR_KEY=... node scripts/fetch-nonpay.mjs eye|dental|ortho|korean
import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) { console.error('DATA_GO_KR_KEY 환경변수가 필요합니다.'); process.exit(1); }
const BASE = 'https://apis.data.go.kr/B551182/nonPaymentDamtInfoService';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 진료과별 항목 묶음. 코드는 비급여코드(npayCd) 또는 소분류(npaySdivCd) */
const ALL_GROUPS = {
 eye: [
  { key: 'lasik', label: '라식', codes: ['2Z9610001'] },
  { key: 'lasek', label: '라섹', codes: ['2Z9620001'] },
  { key: 'premium-iol', label: '다초점·난시교정 인공수정체(조절성 인공수정체)', codes: ['1992A080'] },
  { key: 'ortho-k', label: '드림렌즈(굴절교정렌즈)', codes: ['1992B010'] },
  { key: 'cxl', label: '각막교차결합술', codes: ['SZ6690000'] },
  { key: 'oct', label: '안구광학단층촬영(OCT)', codes: ['EZ7960000'] },
  { key: 'corneal-topography', label: '각막단층촬영', codes: ['EZ7980000'] },
  { key: 'biometry', label: '눈의 계측검사', codes: ['1023E010'] },
  { key: 'tear-lipid', label: '눈물 지질층 두께 측정', codes: ['EZ7990000'] },
  { key: 'eye-ultrasound', label: '안구 초음파', codes: ['EB4110001'] },
  { key: 'serum-drops', label: '자가혈청 안약', codes: ['SZ6660000'] },
 ],
 dental: [
  { key: 'implant', label: '치과 임플란트(1치당)', codes: ['1180Z010'] },
  { key: 'crown', label: '크라운', codes: ['1180Z020'] },
  { key: 'inlay', label: '인레이', codes: ['1100Z010'] },
  { key: 'onlay', label: '온레이', codes: ['1100Z020'] },
  { key: 'resin', label: '광중합형 복합레진 충전', codes: ['1100Z030'] },
  { key: 'scaling', label: '치석제거(스케일링)', codes: ['1100Z040'] },
  { key: 'post-core', label: '포스트 코어', codes: ['1100Z070'] },
  { key: 'tooth-transplant', label: '자가치아 이식술', codes: ['1100Z050'] },
 ],
 ortho: [
  { key: 'manual-therapy', label: '도수치료', codes: ['1070Z050'] },
  { key: 'eswt', label: '체외충격파치료(근골격계)', codes: ['1091B020'] },
  { key: 'prolotherapy', label: '증식치료(프롤로치료)', codes: ['1070Z060'] },
  { key: 'neuroplasty', label: '경피적 경막외강 신경성형술', codes: ['1091K020'] },
  { key: 'mri-lumbar', label: '허리(요천추) MRI', codes: ['1032A320'] },
  { key: 'mri-cervical', label: '목(경추) MRI', codes: ['1032A300'] },
  { key: 'mri-knee', label: '무릎(슬관절) MRI', codes: ['1032A450'] },
  { key: 'mri-shoulder', label: '어깨(견관절) MRI', codes: ['1032A400'] },
  { key: 'joint-ultrasound', label: '관절 초음파', codes: ['1025B600'] },
 ],
 korean: [
  { key: 'chuna', label: '추나요법', codes: ['1140Z020'] },
  { key: 'yakchim', label: '약침술', codes: ['1140Z010'] },
  { key: 'hanbang-pt', label: '한방물리요법', codes: ['1140Z030'] },
  { key: 'sasang', label: '사상체질검사', codes: ['1130Z020'] },
  { key: 'thermography', label: '경피온열검사', codes: ['1130Z050'] },
 ],
};
const DEPT = process.argv[2] ?? 'eye';
const GROUPS = ALL_GROUPS[DEPT];
if (!GROUPS) { console.error('진료과를 지정하세요: eye, dental, ortho, korean'); process.exit(1); }
const OUT = DEPT === 'eye' ? 'data/nonpay.json' : `data/nonpay-${DEPT}.json`;
const TARGET_TYPES = DEPT === 'dental' ? ['상급종합', '종합병원', '병원', '치과병원'] : DEPT === 'korean' ? ['한방병원'] : ['상급종합', '종합병원', '병원'];

async function call(op, params, timeoutMs = 60000) {
  const qs = new URLSearchParams({ _type: 'json', ...params }).toString();
  const url = `${BASE}/${op}?serviceKey=${KEY}&${qs}`;
  for (let attempt = 1; attempt <= 8; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      const json = JSON.parse(await res.text());
      if (String(json.response?.header?.resultCode) !== '00') throw new Error(JSON.stringify(json).slice(0, 160));
      const body = json.response.body;
      return { total: body.totalCount, items: [].concat(body.items?.item ?? []) };
    } catch {
      if (attempt === 8) return null;
      await sleep(1500 * attempt);
    }
  }
}

async function all(op, params) {
  const rows = 500; let page = 1; const out = [];
  for (;;) {
    const r = await call(op, { ...params, numOfRows: rows, pageNo: page });
    if (!r) return null;
    out.push(...r.items);
    if (out.length >= r.total || r.items.length === 0) return out;
    page++;
  }
}

// 1) 항목코드 → 묶음
const codes = await all('getNonPaymentItemCodeList2', {});
if (!codes) throw new Error('항목코드 목록을 받지 못했습니다.');
const groupOf = new Map();
for (const c of codes) {
  const g = GROUPS.find((g) => g.codes.includes(String(c.npayCd)) || g.codes.includes(String(c.npaySdivCd)));
  if (g) groupOf.set(String(c.npayCd), g.key);
}
console.log(`${DEPT} 관련 항목코드 ${groupOf.size}개`);

// 2) 병원급 기관별 상세
const src = JSON.parse(await readFile(`data/${DEPT}.json`, 'utf8'));
const targets = src.items.filter((c) => TARGET_TYPES.includes(c.type));
const hospitals = {}; const failed = []; const skipped = [];
const BUDGET_MS = Number(process.env.TIME_BUDGET_MIN ?? 320) * 60e3; // API가 느릴 때 시간 안에 받은 것까지만 저장
const started = Date.now();
let next = 0;
async function worker() {
  while (next < targets.length) {
    const c = targets[next++];
    if (Date.now() - started > BUDGET_MS) { skipped.push(c.id); continue; }
    const list = await all('getNonPaymentItemHospDtlList', { ykiho: c.id });
    if (!list) { failed.push(c.id); console.warn(`실패: ${c.name}`); continue; }
    const items = list.filter((x) => groupOf.has(String(x.npayCd))).map((x) => ({
      g: groupOf.get(String(x.npayCd)),
      code: String(x.npayCd),
      name: x.yadmNpayCdNm || String(x.npayKorNm).split('/').pop(),
      amt: Number(x.curAmt),
      from: String(x.adtFrDd),
    })).filter((x) => x.amt > 0).sort((a, b) => a.g.localeCompare(b.g) || a.amt - b.amt);
    if (items.length) hospitals[c.id] = { url: list[0]?.urlAddr ?? null, items };
    console.log(`${next}/${targets.length} ${c.name}: 전체 ${list.length}, 해당 ${items.length}`);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
// 이번에 못 받은 기관은 지난번 값을 유지
const prev = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => null);
for (const id of [...failed, ...skipped]) if (prev?.hospitals?.[id]) hospitals[id] = prev.hospitals[id];
if (failed.length > (targets.length - skipped.length) * 0.1) throw new Error(`실패가 너무 많습니다 (${failed.length}/${targets.length})`);

const fetchedAt = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
await writeFile(OUT, JSON.stringify({
  source: '건강보험심사평가원 비급여진료비정보조회서비스',
  fetchedAt, targets: targets.length, failed, skipped,
  groups: GROUPS.map(({ key, label }) => ({ key, label })),
  hospitals,
}, null, 1) + '\n');
console.log(`저장: 가격이 있는 기관 ${Object.keys(hospitals).length}곳, 실패 ${failed.length}곳, 시간 초과로 건너뜀 ${skipped.length}곳`);
