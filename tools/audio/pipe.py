#!/usr/bin/env python3
"""Căn thời gian từng câu: tải MP3 -> whisper (mốc thời gian từng từ) -> khớp với lời văn chính thức.

  python3 pipe.py align <id> <mp3-url-hoặc-đường-dẫn> <transcript.txt> [giây_tối_đa] [model]
     transcript.txt: lời văn chính thức, mỗi đoạn một dòng.
     Kết quả: work/raw/<id>.align.json (mỗi câu có s/e = giây bắt đầu/kết thúc, cov = tỉ lệ khớp).
"""
import json, os, re, subprocess, sys, difflib, math

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'work', 'raw')
os.makedirs(RAW, exist_ok=True)
_model = None


def model(name='small.en'):
    global _model
    if _model is None:
        from faster_whisper import WhisperModel
        _model = WhisperModel(name, device='cpu', compute_type='int8', cpu_threads=12)
    return _model


ABBR = ['U.S.', 'U.N.', 'U.K.', 'E.U.', 'Mr.', 'Mrs.', 'Ms.', 'Dr.', 'St.', 'Jr.', 'Sr.', 'No.', 'Inc.', 'Co.', 'Corp.',
        'Ltd.', 'a.m.', 'p.m.', 'e.g.', 'i.e.', 'etc.', 'vs.', 'Gov.', 'Sen.', 'Rep.', 'Gen.', 'Lt.', 'Col.', 'Capt.',
        'Prof.', 'Jan.', 'Feb.', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.', 'D.C.', 'Ph.D.', 'Mt.', 'Ft.']


def split_sents(text):
    t = text
    for i, a in enumerate(ABBR):
        t = t.replace(a, a.replace('.', '\u2024'))
    t = re.sub(r'(\d)\.(\d)', '\\1\u2024\\2', t)
    out, buf = [], ''
    i = 0
    while i < len(t):
        buf += t[i]
        if t[i] in '.!?':
            j = i + 1
            while j < len(t) and t[j] in '"”’\'':
                buf += t[j]; j += 1
            if j >= len(t) or (t[j] == ' ' and j + 1 < len(t) and re.match(r'["“‘]?[A-Z0-9]', t[j + 1:])):
                out.append(buf.strip()); buf = ''
                i = j
                continue
            i = j
            continue
        i += 1
    if buf.strip():
        out.append(buf.strip())
    return [s.replace('\u2024', '.') for s in out if s]


def norm(w):
    w = w.lower().replace('’', "'").replace('‘', "'")
    w = re.sub(r"[^a-z0-9']", '', w)
    return w.strip("'")


def tokens(s):
    return [x for x in (norm(w) for w in re.split(r'[\s—–-]+', s)) if x]


def transcribe(path, max_sec=None, name='small.en', prompt=None):
    import numpy as np
    cmd = ['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', '16000']
    if max_sec:
        cmd += ['-t', str(max_sec)]
    raw = subprocess.run(cmd + ['-f', 's16le', '-'], check=True, capture_output=True).stdout
    audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
    segs, info = model(name).transcribe(audio, language='en', word_timestamps=True, beam_size=5,
                                        vad_filter=False, condition_on_previous_text=True, initial_prompt=prompt)
    words, text = [], []
    for s in segs:
        text.append(s.text)
        for w in s.words:
            words.append({'w': w.word.strip(), 's': round(w.start, 3), 'e': round(w.end, 3), 'p': round(w.probability, 3)})
    return words, ' '.join(t.strip() for t in text)


def align(sents, words):
    st = []  # (sent_idx, token)
    for i, s in enumerate(sents):
        for t in tokens(s):
            st.append((i, t))
    wt = []  # (word_idx, token) - whisper words may contain several tokens e.g. "U.S."
    for j, w in enumerate(words):
        for t in tokens(w['w']):
            wt.append((j, t))
    sm = difflib.SequenceMatcher(None, [t for _, t in st], [t for _, t in wt], autojunk=False)
    match = {}
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            match[a + k] = wt[b + k][0]
    res = []
    for i, s in enumerate(sents):
        idx = [k for k, (si, _) in enumerate(st) if si == i]
        m = [match[k] for k in idx if k in match]
        cov = len(m) / max(1, len(idx))
        if m:
            res.append({'t': s, 's': words[min(m)]['s'], 'e': words[max(m)]['e'], 'cov': round(cov, 2),
                        'first': idx[0] in match, 'last': idx[-1] in match,
                        'tok': [{'t': st[k][1], 'p': words[match[k]]['p'] if k in match else 0} for k in idx]})
        else:
            res.append({'t': s, 's': None, 'e': None, 'cov': 0, 'first': False, 'last': False,
                        'tok': [{'t': st[k][1], 'p': 0} for k in idx]})
    return res


def cmd_align(id_, src, transcript, max_sec=None, name='small.en'):
    mp3 = os.path.join(RAW, id_ + '.mp3')
    if not os.path.exists(mp3):
        if src.startswith('http'):
            subprocess.run(['curl', '-sL', '-m', '120', '-A', 'Mozilla/5.0', '-o', mp3, src], check=True)
        else:
            subprocess.run(['cp', src, mp3], check=True)
    wf = os.path.join(RAW, id_ + '.words.json')
    if os.path.exists(wf):
        words = json.load(open(wf))['words']
    else:
        words, text = transcribe(mp3, max_sec, name)
        json.dump({'words': words, 'text': text}, open(wf, 'w'))
    if transcript is None:
        return words
    sents = []
    for p in transcript:
        sents += split_sents(p)
    al = align(sents, words)
    json.dump(al, open(os.path.join(RAW, id_ + '.align.json'), 'w'), indent=1)
    return al


def dur(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                         capture_output=True, text=True).stdout
    return float(out.strip())


def cut(id_, start, end, out_path, src=None):
    src = src or os.path.join(RAW, id_ + '.mp3')
    a = max(0, start)
    d = end - a
    af = f'afade=t=in:st=0:d=0.08,afade=t=out:st={max(0, d - 0.12):.3f}:d=0.12,loudnorm=I=-16:TP=-1.5:LRA=11'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{a:.3f}', '-i', src, '-t', f'{d:.3f}', '-af', af,
                    '-ac', '1', '-ar', '44100', '-b:a', '48k', '-map_metadata', '-1', out_path], check=True)
    return a


if __name__ == '__main__':
    # python3 pipe.py align <id> <mp3-url-hoặc-đường-dẫn> <transcript.txt> [giây_tối_đa] [model]
    if len(sys.argv) >= 5 and sys.argv[1] == 'align':
        paras = [p.strip() for p in open(sys.argv[4], encoding='utf-8').read().split('\n') if p.strip()]
        al = cmd_align(sys.argv[2], sys.argv[3], paras, float(sys.argv[5]) if len(sys.argv) > 5 else None,
                       sys.argv[6] if len(sys.argv) > 6 else 'small.en')
        for i, x in enumerate(al):
            print(i, x['s'], x['e'], x['cov'], x['t'][:100])
    else:
        print(__doc__)
