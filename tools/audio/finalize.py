#!/usr/bin/env python3
"""staged.json + tr.json + gloss.json -> <game>/data/news/clips.json ; copy out_audio/*.mp3 -> <game>/audio/

gloss.json: {"<id bài>": [{"p": "v", "i": "/.../", "m": "nghĩa theo ngữ cảnh"}, ...]} — một mục cho mỗi chỗ trống, đúng thứ tự."""
import json, os, shutil
import clipper
GAME = clipper.GAME
HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
st = json.load(open(os.path.join('work', 'staged.json')))
tr = json.load(open('tr.json')) if os.path.exists('tr.json') else {}
gloss = json.load(open('gloss.json')) if os.path.exists('gloss.json') else {}
spec = {s['id']: s for s in json.load(open('spec.json'))}
os.makedirs(os.path.join(GAME, 'audio'), exist_ok=True)
os.makedirs(os.path.join(GAME, 'data', 'news'), exist_ok=True)
out, used = [], set()
for c in st:
    base = os.path.basename(c['audio'])[:-4]
    if base not in spec:
        continue
    t = tr.get(base, {})
    c = dict(c, vi=t.get('vi') or c.get('vi') or '', tr=t.get('tr') or c.get('tr') or '')
    g = gloss.get(c['id'])
    if g and len(g) == ' '.join(c['sents']).count('['):
        c['g'] = g
    out.append(c)
    used.add(base)
order = {k: i for i, k in enumerate(['a1', 'a2', 'b1', 'b2', 'c1', 'c2'])}
out.sort(key=lambda c: (order[c['level']], c['kind'], c['id']))
for b in used:
    shutil.copyfile(os.path.join('work', 'out_audio', b + '.mp3'), os.path.join(GAME, 'audio', b + '.mp3'))
# remove audio files no longer referenced
for f in os.listdir(os.path.join(GAME, 'audio')):
    if f.endswith('.mp3') and f[:-4] not in used:
        os.remove(os.path.join(GAME, 'audio', f))
json.dump(out, open(os.path.join(GAME, 'data', 'news', 'clips.json'), 'w'), indent=1, ensure_ascii=False)
print('clips', len(out), 'audio files', len(used), 'missing tr', sum(1 for c in out if not c['tr']), 'missing gloss', sum(1 for c in out if not c.get('g')))
