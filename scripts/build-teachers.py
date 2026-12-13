# 인강 추천 DB(프로젝트 파일 plans/인강추천DB)를 웹앱 데이터로 변환합니다.
# 사용: python3 scripts/build-teachers.py /mnt/project-files/plans/인강추천DB
import json, os, shutil, sys

src = sys.argv[1]
d = json.load(open(os.path.join(src, 'teachers.json')))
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
    out.append({
        'id': t['ID'], 'site': t['플랫폼'], 'subject': t['과목'], 'group': GROUP.get(t['과목'], t['과목']),
        'name': t['강사'], 'kind': t['구분'], 'strength': t['강점'],
        'levels': [n for k, n in LV if t.get(k) == 'O'], 'levelText': t['추천등급'],
        'needs': [x.strip() for x in (t['니즈'] or '').split(',') if x.strip()],
        'course': t['커리큘럼'], 'price': t['가격'], 'rep': t['평판'],
        'repSrc': [x for x in (t['평판출처'] or '').split() if x.startswith('http')],
        'note': t['비고'], 'url': t['공식페이지'], 'photo': photo,
        'curTitle': cur_title, 'cur': rows,
    })
json.dump(out, open('lib/teachers.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'teachers,', sum(1 for x in out if x['photo']), 'photos,', sum(1 for x in out if x['cur']), 'curricula')
