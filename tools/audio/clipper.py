#!/usr/bin/env python3
"""Choose excerpt + blanks for aligned recordings and cut the clip."""
import json, os, re, glob, math
from wordfreq import zipf_frequency
import pipe

GAME = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']
BANDS = {'a1': (5.0, 7.0), 'a2': (4.6, 5.7), 'b1': (4.2, 5.3), 'b2': (3.8, 4.9), 'c1': (3.2, 4.5), 'c2': (1.0, 4.1)}
STOP = set('''a an the and or but if so of to in on at by for from with without about into over after before under
between through during against among as than then that this these those there here it its it's they them their theirs we us our
you your he him his she her hers i me my mine who whom whose which what when where why how not no nor all any both each few more
most other some such only own same too very can will just should now is are was were be been being have has had having do does
did doing would could might must shall may also says said say tells told according percent many much one two three four five six
seven eight nine ten first second third last next new year years time times day days week weeks month months people person thing
things way ways well even still yet however because while although though since until unless whether either neither every
another around across along within upon onto per via told asked added noted explained wrote reported story stories report reported
learning english voa mr mrs ms dr know think get got make made go going went come came take took see saw want wanted use used
look looked find found give gave tell work works lot lots part kind really just like likes something someone anything everything
nothing everyone anyone today yesterday tomorrow ago am pm okay yes yeah oh um uh let lets let's'''.split())


def vocab_by_level():
    out = {}
    for lv in LEVELS:
        s = set()
        for f in glob.glob(os.path.join(GAME, 'data', 'vocab', lv, '*.json')):
            for it in json.load(open(f)):
                if ' ' not in it['w']:
                    s.add(it['w'].lower())
        out[lv] = s
    return out


VOCAB = vocab_by_level()


def lemma_in(word, vs):
    w = word.lower()
    for c in (w, w[:-1] if w.endswith('s') else None, w[:-2] if w.endswith('es') else None, w[:-3] + 'y' if w.endswith('ies') else None,
              w[:-2] if w.endswith('ed') else None, w[:-1] if w.endswith('ed') else None, w[:-3] if w.endswith('ing') else None,
              w[:-3] + 'e' if w.endswith('ing') else None, w[:-2] if w.endswith('ly') else None):
        if c and c in vs:
            return True
    return False


def pick_excerpt(al, min_dur, max_dur, min_sents=3, max_sents=9, start_at=0):
    """Contiguous well-aligned sentences from start_at."""
    best = None
    for st in range(start_at, len(al)):
        run = []
        for s in al[st:]:
            if s['s'] is None or s['cov'] < 0.85 or not s['first'] or not s['last']:
                break
            if len(s['t']) < 12:
                break
            run.append(s)
            d = run[-1]['e'] - run[0]['s']
            if d > max_dur or len(run) > max_sents:
                run.pop()
                break
        if run and run[-1]['e'] - run[0]['s'] >= min_dur and len(run) >= min_sents:
            return al.index(run[0]), al.index(run[-1])
        if best is None and run:
            best = (al.index(run[0]), al.index(run[-1]))
    return None


TOK = re.compile(r"[A-Za-z][A-Za-z'’\-]*[A-Za-z]|[A-Za-z]")


def choose_blanks(sents, probs, level, n_target):
    """sents: list of str. probs: list of list of whisper probability per token (aligned to pipe.tokens order).
    Returns list of (sent_idx, char_start, char_end, word)."""
    lo, hi = BANDS[level]
    lvl_i = LEVELS.index(level)
    cands = []
    for si, s in enumerate(sents):
        toks = list(TOK.finditer(s))
        ptoks = pipe.tokens(s)
        pr = probs[si] if si < len(probs) else []
        for ti, m in enumerate(toks):
            w = m.group(0)
            if ti == 0 or "'" in w or '’' in w or '-' in w or len(w) < 3:
                continue
            if w[0].isupper():
                continue
            lw = w.lower()
            if lw in STOP:
                continue
            # whisper confidence for this token (approximate index match)
            p = 1.0
            try:
                k = ptoks.index(lw)
                p = pr[k] if k < len(pr) else 1.0
            except ValueError:
                pass
            if p < 0.6:
                continue
            z = zipf_frequency(lw, 'en')
            if z <= 0:
                continue
            score = 0.0
            if lo <= z <= hi:
                score += 2
            else:
                score -= min(abs(z - lo), abs(z - hi)) * 2
            if lemma_in(lw, VOCAB[level]):
                score += 3
            elif any(lemma_in(lw, VOCAB[LEVELS[j]]) for j in range(max(0, lvl_i - 1), min(6, lvl_i + 2))):
                score += 1.2
            score += min(len(lw), 10) * 0.08 + p * 0.5
            cands.append({'si': si, 'a': m.start(), 'b': m.end(), 'w': w, 'score': score, 'ti': ti})
    chosen = []
    used_words = set()

    def stem(w):
        w = w.lower()
        for suf in ('ies', 'es', 's', 'ed', 'ing'):
            if w.endswith(suf) and len(w) - len(suf) >= 4:
                return w[:-len(suf)]
        return w

    def ok(c):
        if stem(c['w']) in used_words:
            return False
        same = [x for x in chosen if x['si'] == c['si']]
        if len(same) >= 2:
            return False
        if any(abs(x['ti'] - c['ti']) <= 1 for x in same):
            return False
        return True
    # pass 1: best per sentence
    for si in range(len(sents)):
        cs = sorted([c for c in cands if c['si'] == si and c['score'] > 0.5 and ok(c)], key=lambda c: -c['score'])
        if cs and len(chosen) < n_target:
            chosen.append(cs[0]); used_words.add(stem(cs[0]['w']))
    # pass 2: fill up
    for c in sorted(cands, key=lambda c: -c['score']):
        if len(chosen) >= n_target:
            break
        if c['score'] > 0.5 and ok(c) and c not in chosen:
            chosen.append(c); used_words.add(stem(c['w']))
    # trim if too many sentences got one: keep top n_target by score
    chosen = sorted(chosen, key=lambda c: -c['score'])[:n_target]
    return sorted(chosen, key=lambda c: (c['si'], c['a']))


def apply_blanks(sents, chosen):
    out = list(sents)
    for c in sorted(chosen, key=lambda c: (c['si'], -c['a'])):
        s = out[c['si']]
        out[c['si']] = s[:c['a']] + '[' + c['w'] + ']' + s[c['b']:]
    return out


def make_clip(id_, al, i0, i1, out_dir, pad_a=0.3, pad_b=0.45, src=None):
    seg = al[i0:i1 + 1]
    start = max(0, seg[0]['s'] - pad_a)
    end = seg[-1]['e'] + pad_b
    if i1 + 1 < len(al) and al[i1 + 1]['s']:
        end = min(end, al[i1 + 1]['s'] - 0.05)
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, id_ + '.mp3')
    a = pipe.cut(id_, start, end, out, src)
    d = pipe.dur(out)
    times = []
    for k, s in enumerate(seg):
        t0 = max(0, s['s'] - a - 0.12)
        t1 = min(d, s['e'] - a + 0.25)
        if k + 1 < len(seg):
            t1 = min(t1, seg[k + 1]['s'] - a - 0.02)
        times.append([round(t0, 2), round(t1, 2)])
    return out, times, round(d, 2)


def difficulty(sents):
    ws = [w.lower() for s in sents for w in TOK.findall(s) if w.lower() not in STOP and len(w) > 2 and not w[0].isupper()]
    if not ws:
        return 5
    zs = sorted(zipf_frequency(w, 'en') for w in ws)
    low = zs[:max(1, len(zs) // 4)]
    nwords = sum(len(s.split()) for s in sents) / len(sents)
    return sum(low) / len(low) - nwords * 0.03
