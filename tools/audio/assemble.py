#!/usr/bin/env python3
"""Build data/news/clips.json + audio/*.mp3 from spec.json (+ tr.json translations).

spec.json: [{"id": "voa-wright-brothers", "kind": "news"|"conf", "src_id": raw id, "i0": int, "i1": int,
             "levels": ["a2","b1"], "topic": "history", "title": "...", "src": {...}, "nblank": 7, "fix": {...}}]
  - for kind=news the sentences come from raw/<src_id>.align.json (official VOA transcript)
  - for kind=conf they come from raw/<src_id>.sents.json (proofread whisper sentences with times)
tr.json: {"voa-wright-brothers": {"vi": "...", "tr": "..."}}
"""
import json, os, sys, shutil
import clipper, pipe

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = clipper.GAME
spec = json.load(open(os.path.join(HERE, 'spec.json')))
tr = json.load(open(os.path.join(HERE, 'tr.json'))) if os.path.exists(os.path.join(HERE, 'tr.json')) else {}
OUT_AUDIO = os.path.join(HERE, 'work', 'out_audio')
os.makedirs(OUT_AUDIO, exist_ok=True)
only = set(sys.argv[1:])

staged_file = os.path.join(HERE, 'work', 'staged.json')
staged = {c['id']: c for c in json.load(open(staged_file))} if os.path.exists(staged_file) else {}

for sp in spec:
    if only and sp['id'] not in only:
        continue
    if sp['kind'] == 'news':
        al = json.load(open(os.path.join(pipe.RAW, sp['src_id'] + '.align.json')))
    else:
        f = os.path.join(pipe.RAW, sp['src_id'] + '.align.json')
        al = json.load(open(f if os.path.exists(f) else os.path.join(pipe.RAW, sp['src_id'] + '.sents.json')))
    i0, i1 = sp['i0'], sp['i1']
    seg = al[i0:i1 + 1]
    sents = [s['t'] for s in seg]
    for k, v in (sp.get('fix') or {}).items():
        sents[int(k)] = v
    probs = [[t['p'] for t in s.get('tok', [])] for s in seg]
    src_mp3 = os.path.join(pipe.RAW, sp['src_id'] + '.mp3')
    out, times, d = clipper.make_clip(sp['id'], al, i0, i1, OUT_AUDIO, src=src_mp3)
    for lv in sp['levels']:
        n = sp.get('nblank') or max(5, min(8, round(len(sents) * 1.0)))
        ch = clipper.choose_blanks(sents, probs, lv, n)
        if sp.get('blanks', {}).get(lv):
            want = [w.lower() for w in sp['blanks'][lv]]
            # manual override: blank exactly these words (first occurrence each)
            import re
            ch = []
            for w in want:
                for si, s in enumerate(sents):
                    m = re.search(r'(?<![A-Za-z\[])' + re.escape(w) + r'(?![A-Za-z\]])', s, re.I)
                    if m and not any(c['si'] == si and c['a'] == m.start() for c in ch):
                        ch.append({'si': si, 'a': m.start(), 'b': m.end(), 'w': s[m.start():m.end()], 'ti': 0})
                        break
            ch.sort(key=lambda c: (c['si'], c['a']))
        bs = clipper.apply_blanks(sents, ch)
        cid = sp['id'] + '-' + lv if len(sp['levels']) > 1 else sp['id']
        t = tr.get(sp['id'], {})
        staged[cid] = {
            'id': cid, 'level': lv, 'topic': sp['topic'], 'kind': sp['kind'],
            'title': sp['title'], 'vi': t.get('vi', ''), 'sents': bs, 'times': times, 'tr': t.get('tr', ''),
            'audio': 'audio/' + sp['id'] + '.mp3', 'dur': d, 'src': sp['src'],
        }
        if sp.get('fmt'):
            staged[cid]['fmt'] = sp['fmt']
        print(cid, lv, d, 's', [c['w'] for c in ch])

json.dump(list(staged.values()), open(staged_file, 'w'), indent=1, ensure_ascii=False)
print('staged', len(staged))
