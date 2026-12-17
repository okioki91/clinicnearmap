# 기관 상세 페이지 주소(slug) 표를 만든다. 한번 정한 주소는 바꾸지 않고, 새 기관만 추가한다.
# 사용: python3 scripts/make-slugs.py eye
import json, os, re, sys
from korean_romanizer.romanizer import Romanizer
dept = sys.argv[1]
HOSP = {'상급종합', '종합병원', '병원', '치과병원'}
is_target = {
    'eye': lambda c: (c['type'] == '의원' and '안과' in c['name']) or c['type'] in HOSP,
    'dental': lambda c: c['type'] in HOSP | {'치과의원'},
    'ortho': lambda c: (c['type'] == '의원' and '정형외과' in c['name']) or c['type'] in {'상급종합', '종합병원', '병원'},
    'plastic': lambda c: (c['type'] == '의원' and '성형외과' in c['name']) or c['type'] in {'상급종합', '종합병원', '병원'},
    'korean': lambda c: c['type'] in {'한의원', '한방병원'},
    'internal': lambda c: (c['type'] == '의원' and '내과' in c['name']) or c['type'] in {'상급종합', '종합병원', '병원'},
    'peds': lambda c: (c['type'] == '의원' and ('소아청소년과' in c['name'] or '소아과' in c['name'])) or c['type'] in {'상급종합', '종합병원', '병원'},
    'ent': lambda c: (c['type'] == '의원' and '이비인후과' in c['name']) or c['type'] in {'상급종합', '종합병원', '병원'},
    'derm': lambda c: (c['type'] == '의원' and '피부과' in c['name']) or c['type'] in {'상급종합', '종합병원', '병원'},
}[dept]
items = [c for c in json.load(open(f'data/{dept}.json'))['items'] if is_target(c)]
regions = json.load(open('lib/regions.json'))
path = f'data/slugs-{dept}.json'
slugs = json.load(open(path)) if os.path.exists(path) else {}
used = set(slugs.values())
def rom(s):
    s = re.sub(r'\([^)]*\)', '', s)                      # 괄호 속 한글 표기는 뺀다: YK(와이케이)안과의원
    out = []
    for part in re.findall(r'[가-힣]+|[A-Za-z0-9]+', s):
        if not re.match(r'[가-힣]', part): out.append(part); continue
        try: out.append(Romanizer(part).romanize())
        except Exception:                                 # 로마자 변환기가 못 읽는 글자(겹받침 일부)는 그 글자만 건너뛴다
            r = ''
            for ch in part:
                try: r += Romanizer(ch).romanize()
                except Exception: pass
            out.append(r)
    return re.sub(r'[^a-z0-9]+', '-', ' '.join(out).lower()).strip('-')
new = 0
for c in sorted(items, key=lambda c: (c['opened'] or '', c['id'])):
    if c['id'] in slugs: continue
    sd = regions['sido'].get(c['sidoCode'], {}).get('slug') or 'kr'
    sg = regions['sggu'].get(c['sgguCode'], {}).get('slug')
    base = '-'.join(x for x in (sd, sg, rom(c['name']) or 'clinic') if x)
    slug, n = base, 2
    while slug in used:
        slug, n = f'{base}-{n}', n + 1
    slugs[c['id']] = slug; used.add(slug); new += 1
json.dump(slugs, open(path, 'w'), ensure_ascii=False, indent=0)
print(f'{dept}: 주소 {len(slugs)}개 (새로 {new}개)')
