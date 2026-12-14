# 지하철역 목록(data/stations.json)을 만든다. 역 좌표가 바뀔 때만 다시 돌리면 된다.
# 원본: 전국도시철도역사정보표준데이터 (국가철도공단 철도산업정보센터, 2026-06-30 기준, 이용허락범위 제한 없음)
#       https://www.data.go.kr/data/15013205/standard.do 에서 받은 표를 역번호·역사명·노선명·좌표·운영기관만 남긴 CSV
# 하는 일: 노선별로 따로 적힌 같은 역을 하나로 묶고(같은 이름, 600m 이내), 노선 이름을 흔히 쓰는 이름으로 바꾸고, 주소(slug)를 정한다.
# 사용: python3 scripts/make-stations.py
import csv, json, math, os, re
from collections import Counter, defaultdict
from korean_romanizer.romanizer import Romanizer

SRC = 'data/src/subway-stations-20260630.csv'
AS_OF = '2026-06-30'
OUT = 'data/stations.json'

GYEONGUI_ON_GYEONGWON = {'용산', '이촌', '서빙고', '한남', '옥수', '응봉', '왕십리', '청량리'}
def line_of(row, base):
    ln, op = re.sub(r'\s+', ' ', row['노선명']).strip(), row['운영기관명']
    if ln == '자기부상철도': return None
    if op == '한국철도공사':
        if ln in ('경부선', '경인선', '장항선'): return '1호선'
        if ln == '경원선': return '경의중앙선' if base in GYEONGUI_ON_GYEONGWON else '1호선'
        if ln == '경의중앙선': return '경춘선' if base == '광운대' else '경의중앙선'
        if ln in ('분당선', '수인선'): return '수인분당선'
        if ln == '일산선': return '3호선'
        if ln == '안산과천선': return '4호선'
        return ln
    if ln == '진접선': return '4호선'
    if ln == '인천국제공항선': return '공항철도'
    if ln == '의정부': return '의정부경전철'
    if ln == '에버라인': return '용인에버라인'
    if ln == '김포도시철도': return '김포골드라인'
    if '신림선' in ln: return '신림선'
    m = re.search(r'(\d)호선', ln)
    if m:
        for city in ('인천', '대구', '부산', '광주', '대전'):
            if city in ln or (city in op and '7호선' not in ln): return f'{city} {m.group(1)}호선'
        return f'{m.group(1)}호선'
    return ln

def base_of(name):
    s = re.sub(r'\([^)]*\)', '', name).strip()
    return s[:-1] if s.endswith('역') and len(s) > 2 else s

def dist(a, b, c, d):
    r = math.pi / 180
    x = (d - b) * r * math.cos((a + c) / 2 * r); y = (c - a) * r
    return math.hypot(x, y) * 6371000

def rom(s):
    out = []
    for part in re.findall(r'[가-힣]+|[A-Za-z0-9]+', s):
        if not re.match(r'[가-힣]', part): out.append(part); continue
        try: out.append(Romanizer(part).romanize())
        except Exception:
            out.append(''.join(_safe(ch) for ch in part))
    return re.sub(r'[^a-z0-9]+', '-', ' '.join(out).lower()).strip('-')
def _safe(ch):
    try: return Romanizer(ch).romanize()
    except Exception: return ''

rows = list(csv.DictReader(open(SRC, encoding='utf-8')))
by_name = defaultdict(list)
alias = defaultdict(set)   # 괄호 속 다른 이름: 총신대입구(이수) → 이수
for r in rows:
    b = base_of(r['역사명']); ln = line_of(r, b)
    if not ln: continue
    by_name[b].append((float(r['역위도']), float(r['역경도']), ln))
    for a in re.findall(r'\(([^)]*)\)', r['역사명']): alias[b].add(a.strip())

# 같은 이름이라도 600m 넘게 떨어져 있으면 다른 역으로 본다 (서울 시청과 대전 시청, 2호선 신촌과 경의중앙선 신촌)
stations = []
for b, pts in by_name.items():
    groups = []
    for p in pts:
        hit = next((g for g in groups if any(dist(p[0], p[1], q[0], q[1]) <= 600 for q in g)), None)
        (hit.append(p) if hit else groups.append([p]))
    for g in groups:
        lines = sorted({p[2] for p in g}, key=lambda x: (not x[0].isdigit(), x))
        stations.append({'base': b, 'lines': lines, 'lat': round(sum(p[0] for p in g) / len(g), 6), 'lng': round(sum(p[1] for p in g) / len(g), 6)})

# 이름이 둘인 같은 역을 합친다: 4호선 총신대입구(이수)와 7호선 이수처럼, 괄호 속 이름의 역이 400m 안에 따로 있으면 하나로
for s in list(stations):
    for a in alias[s['base']]:
        t = next((x for x in stations if x is not s and x['base'] == a and dist(s['lat'], s['lng'], x['lat'], x['lng']) <= 400), None)
        if t:
            s['lines'] = sorted(set(s['lines']) | set(t['lines']), key=lambda x: (not x[0].isdigit(), x)); s['aka'] = f'{a}역'
            stations.remove(t); print('  합침:', s['base'], '+', a)

# 시도: 가까운 치과 의료기관 주소로 정한다 (역 주소가 원본에 없어서). 700m 안에서 가장 많은 시도, 없으면 가장 가까운 기관의 시도
clinics = [c for c in json.load(open('data/dental.json'))['items'] if c.get('x') and c.get('y')]
regions = json.load(open('lib/regions.json'))['sido']
for s in stations:
    near = [(dist(s['lat'], s['lng'], c['y'], c['x']), c['sidoCode']) for c in clinics if abs(c['y'] - s['lat']) < 0.05 and abs(c['x'] - s['lng']) < 0.06]
    if not near: near = [(dist(s['lat'], s['lng'], c['y'], c['x']), c['sidoCode']) for c in clinics]
    within = [code for d, code in near if d <= 700]
    code = Counter(within).most_common(1)[0][0] if within else min(near)[1]
    s['sido'] = regions[code]['name']; s['_sidoSlug'] = regions[code]['slug']

# 이름과 주소: 같은 이름의 역이 여럿이면 시도로, 시도도 같으면 노선으로 구별한다. 한번 정한 주소는 바꾸지 않는다.
old = {(x['base'], x['lat'], x['lng']): x['slug'] for x in json.load(open(OUT))['items']} if os.path.exists(OUT) else {}
cnt = Counter(s['base'] for s in stations)
cnt_sido = Counter((s['base'], s['sido']) for s in stations)
used = set(old.values())
for s in sorted(stations, key=lambda s: (s['base'], s['lat'])):
    b = s['base']
    if cnt[b] == 1: tag, stag = '', ''
    elif cnt_sido[(b, s['sido'])] == 1: tag, stag = s['sido'], s['_sidoSlug']
    else: tag, stag = s['lines'][0], rom(s['lines'][0].replace('호선', ' line'))
    s['name'] = f'{b}역' + (f'({tag})' if tag else '')
    key = (b, s['lat'], s['lng'])
    if key in old: s['slug'] = old[key]
    else:
        base = '-'.join(x for x in (rom(b) or 'station', stag) if x)
        slug, n = base, 2
        while slug in used: slug, n = f'{base}-{n}', n + 1
        s['slug'] = slug; used.add(slug)
    del s['_sidoSlug']

stations.sort(key=lambda s: s['name'])
json.dump({'source': '전국도시철도역사정보표준데이터 (국가철도공단)', 'asOf': AS_OF, 'items': stations}, open(OUT, 'w'), ensure_ascii=False, indent=0)
print(f'역 {len(stations)}개 (원본 {len(rows)}행)')
for b, n in cnt.items():
    if n > 1: print('  같은 이름:', [(s['name'], s['slug'], s['lines']) for s in stations if s['base'] == b])
