# 시군구 영문 주소(slug) 표를 만든다. 새 시군구가 생기면 다시 돌리고, 소리 나는 대로 바뀌는 이름(종로, 중랑 등)은 lib/regions.json에서 손으로 고친다.
import json, sys
from korean_romanizer.romanizer import Romanizer
import os
it = [i for f in ('eye', 'dental', 'ortho', 'plastic', 'korean', 'internal', 'peds', 'ent', 'derm') if os.path.exists(f'data/{f}.json') for i in json.load(open(f'data/{f}.json'))['items']]
OLD = json.load(open('lib/regions.json'))['sggu'] if os.path.exists('lib/regions.json') else {}
SIDO = {'110000':('seoul','서울'),'210000':('busan','부산'),'220000':('incheon','인천'),'230000':('daegu','대구'),
 '250000':('daejeon','대전'),'260000':('ulsan','울산'),'310000':('gyeonggi','경기'),'320000':('gangwon','강원'),
 '330000':('chungbuk','충북'),'340000':('chungnam','충남'),'350000':('jeonbuk','전북'),'360000':('jeonnam-gwangju','전남광주'),
 '370000':('gyeongbuk','경북'),'380000':('gyeongnam','경남'),'390000':('jeju','제주'),'410000':('sejong','세종')}
CITY = ['부산','인천','대구','대전','울산','광주','수원','성남','부천','안양','안산','고양','용인','화성','청주','천안','전주','포항','창원']
METRO = {'부산','인천','대구','대전','울산'}
r = lambda s: Romanizer(s).romanize().lower().replace(' ', '')
def split(name):
    for m in ('부산','인천','대구','대전','울산'):
        if name.endswith('군') and name.startswith(m):
            return m, name[len(m):]
    if name.endswith('구') and name != '부산진구':
        for c in CITY:
            if name.startswith(c) and len(name) > len(c) + 1:
                return c, name[len(c):]
    return None, name
def slug_of(part):
    for suf, s in (('구','gu'),('군','gun'),('시','si')):
        if part.endswith(suf) and len(part) > 1:
            return f"{r(part[:-1])}-{s}"
    return r(part)
seen = {}
out = {'sido': {k: {'slug': v[0], 'name': v[1]} for k, v in SIDO.items()}, 'sggu': {}}
for i in it:
    code = i['sgguCode']
    if code in out['sggu']: continue
    if code in OLD:  # 이미 공개한 주소는 바꾸지 않는다
        out['sggu'][code] = OLD[code]; seen[(i['sidoCode'], OLD[code]['slug'])] = code; continue
    city, rest = split(i['sggu'])
    if city and city in METRO:
        name, slug = rest, slug_of(rest)
    elif city:
        name, slug = f"{city} {rest}", f"{r(city)}-{slug_of(rest)}"
    else:
        name, slug = i['sggu'], slug_of(i['sggu'])
    key = (i['sidoCode'], slug)
    assert key not in seen, (key, seen.get(key), code)
    seen[key] = code
    out['sggu'][code] = {'slug': slug, 'name': name}
FIX = {'110016':'jongno-gu','110019':'jungnang-gu','210003':'dongnae-gu','311102':'ansan-sangnok-gu','320100':'gangneung-si','370018':'ulleung-gun'}
for k, v in FIX.items():
    if k in out['sggu']: out['sggu'][k]['slug'] = v
json.dump(out, open('lib/regions.json','w'), ensure_ascii=False, indent=1)
for c,v in sorted(out['sggu'].items()):
    if c not in OLD: print('새 시군구', c, v['name'], v['slug'])
