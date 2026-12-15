# 인강 추천 DB(프로젝트 파일 plans/인강추천DB)를 웹앱 데이터로 변환합니다.
# 사용: python3 scripts/build-teachers.py /mnt/project-files/plans/인강추천DB
import glob, json, os, re, shutil, sys

src = sys.argv[1]
d = json.load(open(os.path.join(src, 'teachers.json')))
# 공식 사이트 강좌 검수 결과(가장 최근 파일): official_lectures_YYYY-MM-DD.json
off_files = sorted(glob.glob(os.path.join(src, 'official_lectures_*.json')))
off = json.load(open(off_files[-1])) if off_files else {'teachers': {}, 'subjectFix': {}, 'checked': ''}


def norm(s):
    return re.sub(r'[\s\[\]()<>·:,._\-‘’\'"`]', '', s or '').lower()


def check(rows, lec, note):
    # 판정: 2028 강좌가 열렸는지, 커리큘럼 강좌 중 공식 목록에서 찾은 수
    titles = [norm(x[0]) for x in lec]
    has28 = any('2028' in x[0] for x in lec)
    opened = any(x[1] in ('진행', '제작중', '예약') for x in lec)
    names = []
    for r in rows:
        n = re.sub(r'\[[^\]]*\]|\([^)]*\)|20\d\d|new', '', r[2] or '', flags=re.I)
        n = norm(n)
        if len(n) >= 2 and n not in names:
            names.append(n)
    found = sum(1 for n in names if any(n[:6] in t for t in titles))
    if not lec:
        v = 'none'
    elif has28:
        v = 'ok'
    elif opened:
        v = 'open'
    else:
        v = 'old'
    return {'v': v, 'cur': [found, len(names)], 'note': note or '', 'date': off.get('checked', '')}

GROUP = {'통합과학': '탐구', '통합사회': '탐구', '통합사회+한국사': '탐구'}
LV = [('g_노베', '노베'), ('g_하위', '하위'), ('g_중위', '중위'), ('g_상위', '상위'), ('g_내신', '내신')]
out = []
os.makedirs('public/t', exist_ok=True)
for t in d:
    cur_title, rows, sec = '', [], ''
    im = t.get('커리큘럼이미지') or ''
    key = os.path.splitext(os.path.basename(im))[0]
    p = os.path.join(src, 'curtext', key + '.txt')
    if key and os.path.exists(p):
        for line in open(p, encoding='utf-8'):
            line = line.rstrip('\n')
            if not line.strip():
                continue
            if line.startswith('## '):
                sec = line[3:].strip()
            elif line.startswith('# '):
                cur_title = line[2:].strip()
            else:
                parts = [x.strip() for x in line.split('|')]
                parts += [''] * (3 - len(parts))
                rows.append([sec, parts[0], parts[1], ' | '.join(parts[2:]).strip(' |')])
    photo = bool(t.get('사진')) and os.path.exists(os.path.join(src, t['사진']))
    if photo:
        shutil.copyfile(os.path.join(src, t['사진']), f"public/t/{t['ID']}.jpg")
    o = off['teachers'].get(t['ID'], {})
    lec = o.get('lec', [])
    subj = off.get('subjectFix', {}).get(t['ID'], t['과목'])
    out.append({
        'id': t['ID'], 'site': t['플랫폼'], 'subject': subj, 'group': GROUP.get(subj, subj),
        'name': t['강사'], 'kind': t['구분'], 'strength': t['강점'],
        'levels': [n for k, n in LV if t.get(k) == 'O'], 'levelText': t['추천등급'],
        'needs': [x.strip() for x in (t['니즈'] or '').split(',') if x.strip()],
        'course': t['커리큘럼'], 'price': t['가격'], 'rep': t['평판'],
        'repSrc': [x for x in (t['평판출처'] or '').split() if x.startswith('http')],
        'note': t['비고'], 'url': t['공식페이지'], 'photo': photo,
        'curTitle': cur_title, 'cur': rows,
        'lec': lec, 'chk': check(rows, lec, o.get('note')),
    })
json.dump(out, open('lib/teachers.json', 'w'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(Counter(x['chk']['v'] for x in out))
print(len(out), 'teachers,', sum(1 for x in out if x['photo']), 'photos,', sum(1 for x in out if x['cur']), 'curricula')
