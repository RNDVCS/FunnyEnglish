#!/usr/bin/env python3
"""
Tải danh sách từ vựng chính thức của Cambridge English rồi lập bảng  từ -> cấp  cho tools/validate.js.

    python3 tools/cambridge/fetch.py

Nguồn (tải trực tiếp từ cambridgeenglish.org, không đưa lên repo vì thuộc bản quyền Cambridge):
  * Pre A1 Starters, A1 Movers, A2 Flyers word list  -> Starters + Movers = A1, Flyers = A2
  * A2 Key vocabulary list                            -> A2
  * B1 Preliminary vocabulary list                    -> B1
Kết quả: tools/cambridge/levels.json  (đã có trong .gitignore)
    { "word": { "a1": "n v", "a2": "n", "b1": "*" , "f": 5.1 } }
    - mỗi cấp ghi các loại từ mà danh sách cho (dấu * = không rõ loại từ)
    - "f": tần suất Zipf (thư viện wordfreq, nếu đã cài) để nhận ra từ rất thông dụng
Cần: pdftotext (gói poppler-utils) và curl.
"""
import json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
PDF = os.path.join(HERE, 'pdf')
OUT = os.path.join(HERE, 'levels.json')
SOURCES = {
    'yle': 'https://www.cambridgeenglish.org/pl/Images/149681-yle-flyers-word-list.pdf',
    'ket': 'https://www.cambridgeenglish.org/Images/506886-a2-key-2020-vocabulary-list.pdf',
    'pet': 'https://www.cambridgeenglish.org/Images/506887-b1-preliminary-vocabulary-list.pdf',
}
JUNK = {'n', 'v', 'adj', 'adv', 'ad', 'prep', 'det', 'pron', 'conj', 'excl', 'exclam', 'int', 'poss', 'dis', 'av', 'mv', 'pl', 'phr'}
GRAM = {'phrase', 'prepositional', 'noun', 'verb', 'adjective', 'adverb', 'determiner', 'pronoun', 'conjunction',
        'exclamation', 'interrogative', 'possessive', 'discourse', 'marker', 'preposition'}
POS_YLE = {'n', 'v', 'adj', 'adv', 'prep', 'det', 'pron', 'conj', 'excl', 'int', 'poss', 'dis', 'av'}
POS_MAP = {'exclam': 'int', 'excl': 'int', 'mv': 'v', 'av': 'v', 'poss': 'det', 'dis': 'adv', 'int': 'int'}


def fetch():
    os.makedirs(PDF, exist_ok=True)
    for k, url in SOURCES.items():
        pdf, txt = os.path.join(PDF, k + '.pdf'), os.path.join(PDF, k + '.txt')
        if not os.path.exists(txt):
            if not os.path.exists(pdf):
                print('Tải', url)
                subprocess.run(['curl', '-sSL', '-m', '120', '-A', 'Mozilla/5.0', '-o', pdf, url], check=True)
            with open(pdf, 'rb') as fh:
                if fh.read(4) != b'%PDF':
                    os.remove(pdf)
                    sys.exit('Không tải được ' + url + ' (máy chủ trả về không phải PDF). Thử lại sau.')
            subprocess.run(['pdftotext', '-layout', pdf, txt], check=True)


def norm_pos(s):
    s = s.replace('phr v', 'phr').replace('prep phr', 'phr')
    out = set()
    for t in re.split(r'[\s,&+]+', s):
        t = t.strip('.')
        if not t:
            continue
        t = POS_MAP.get(t, t)
        if t in ('n', 'v', 'adj', 'adv', 'prep', 'det', 'pron', 'conj', 'int', 'phr', 'pl'):
            out.add('n' if t == 'pl' else t)
    return out


def variants(h):
    """'a/an' -> a, an ; 'blond(e)' -> blond, blonde"""
    h = re.sub(r'\s+', ' ', h.replace('’', "'").strip().strip(',;:'))
    out = set()
    for part in re.split(r'\s*/\s*', h):
        m = re.match(r'^(.*?)\(([a-z\[\]]+)\)(.*)$', part.strip())
        if m:
            a, b, c = m.groups()
            b = b.replace('[', '').replace(']', '')
            out |= {(a + c).strip(), (a + b + c).strip()}
        elif part.strip():
            out.add(part.strip())
    res = set()
    for o in out:
        toks = o.lower().split(' ')
        while len(toks) > 1 and toks[-1] in JUNK:
            toks.pop()
        o = ' '.join(toks)
        if o and o not in JUNK and not any(t in GRAM for t in toks) and re.match(r"^[a-z][a-z '\-.]*$", o):
            res.add(o)
    return res


def parse_cefr(path):
    words = {}
    txt = open(path, encoding='utf-8').read()
    m = re.search(r'^\s*Appendix 1\s*$', txt, re.M)
    main, appendix = (txt[:m.start()], txt[m.end():]) if m else (txt, '')
    for line in main.splitlines():
        for seg in re.split(r'\s{3,}', line.strip()):
            seg = seg.strip()
            if not seg or seg[0] in '•©':
                continue
            m = re.match(r"^([A-Za-z][A-Za-z '’/\-.()\[\]]*?)\s*\(([a-z ,&.]+)\)\s*$", seg)
            if m:
                pos = norm_pos(m.group(2))
                if pos:
                    for v in variants(m.group(1)):
                        words.setdefault(v, set()).update(pos)
    for line in appendix.splitlines():
        if line.strip().startswith('©') or 'Page' in line or 'Vocabulary List' in line:
            continue
        for seg in re.split(r'\s{2,}', line.strip()):
            seg = re.sub(r'\((n|v|adj|adv)\)', '', seg).strip()
            if re.match(r"^[a-z][a-z '\-/()\[\]]*$", seg) and len(seg.split()) <= 3:
                for v in variants(seg):
                    words.setdefault(v, set()).add('*')
    return words


def parse_yle(path):
    lines = open(path, encoding='utf-8').read().splitlines()
    idx = {}
    for i, l in enumerate(lines):
        s = l.strip()
        if s in ('Pre A1 Starters A–Z wordlist', 'A1 Movers A–Z wordlist', 'A2 Flyers A–Z wordlist') and s not in idx:
            idx[s] = i
        if s == 'Pre A1 Starters and A1 Movers' and 'end' not in idx:
            idx['end'] = i
    secs = [('starters', 'Pre A1 Starters A–Z wordlist', 'A1 Movers A–Z wordlist'),
            ('movers', 'A1 Movers A–Z wordlist', 'A2 Flyers A–Z wordlist'),
            ('flyers', 'A2 Flyers A–Z wordlist', 'end')]
    res = {}
    for name, a, b in secs:
        ws = {}
        for line in lines[idx[a]:idx[b]]:
            if 'wordlist' in line or 'Grammatical key' in line:
                continue
            for seg in re.split(r'\s{2,}', line.strip()):
                seg = seg.strip()
                if not seg or not (seg[0].islower() or seg.startswith('T-shirt') or seg.startswith('TV')):
                    continue
                toks = seg.split(' ')
                head, pos = [], set()
                for j, t in enumerate(toks):
                    if t in POS_YLE and head:
                        pos = norm_pos(' '.join(x for x in toks[j:] if x in POS_YLE or x == '+'))
                        break
                    head.append(t)
                else:
                    if len(toks) > 1:
                        continue
                h = re.sub(r'\((UK|US)[^)]*\)', '', ' '.join(head))
                h = re.sub(r'\((for|as in) [^)]*\)', '', h)
                for v in variants(h):
                    ws.setdefault(v, set()).update(pos or {'*'})
        res[name] = ws
    return res


def main():
    fetch()
    yle = parse_yle(os.path.join(PDF, 'yle.txt'))
    ket = parse_cefr(os.path.join(PDF, 'ket.txt'))
    pet = parse_cefr(os.path.join(PDF, 'pet.txt'))
    table = {}
    def add(src, lv):
        for w, pos in src.items():
            table.setdefault(w, {}).setdefault(lv, set()).update(pos)
    add(yle['starters'], 'a1'); add(yle['movers'], 'a1')
    add(yle['flyers'], 'a2'); add(ket, 'a2')
    add(pet, 'b1')
    try:
        from wordfreq import zipf_frequency
    except ImportError:
        zipf_frequency = None
        print('(chưa cài wordfreq: bỏ qua tần suất)')
    out = {}
    for w in sorted(table):
        e = {lv: ' '.join(sorted(p)) for lv, p in table[w].items()}
        if zipf_frequency:
            e['f'] = round(zipf_frequency(w, 'en'), 2)
        out[w] = e
    if zipf_frequency:
        # tần suất của các từ thông dụng KHÔNG có trong danh sách (để nhận ra từ B1 mà danh sách bỏ sót)
        from wordfreq import top_n_list
        out['_freq'] = {w: round(zipf_frequency(w, 'en'), 2) for w in top_n_list('en', 15000)
                        if re.match(r"^[a-z][a-z'\-]+$", w) and w not in out and zipf_frequency(w, 'en') >= 3.5}
    json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    n = {lv: sum(1 for w, e in out.items() if w != '_freq' and min(k for k in e if k != 'f') == lv) for lv in ('a1', 'a2', 'b1')}
    print('Đã ghi', os.path.relpath(OUT), '—', len(out), 'mục; cấp thấp nhất:', n)


if __name__ == '__main__':
    main()
