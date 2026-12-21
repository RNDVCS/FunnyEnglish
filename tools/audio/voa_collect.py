#!/usr/bin/env python3
"""Collect VOA Learning English articles (public domain only if produced exclusively by VOA).
Writes articles.json with title, date, url, mp3, paragraphs, credits, ok flag."""
import re, html, json, time, sys, urllib.request, os

UA = 'Mozilla/5.0 (X11; Linux x86_64) BCE-edu-build'
BASE = 'https://learningenglish.voanews.com'
ZONES = {'3521': 'asitis', '1579': 'science', '955': 'health', '986': 'arts'}
PAGES = int(sys.argv[1]) if len(sys.argv) > 1 else 5
P0 = int(sys.argv[2]) if len(sys.argv) > 2 else 0
if len(sys.argv) > 3:
    ZONES = {z: n for z, n in ZONES.items() if z in sys.argv[3].split(',')}
BANNED = ['associated press', 'reuters', 'afp', 'agence france', 'agence-france', 'france presse', 'france-presse', 'bloomberg', 'the conversation', 'cnn', 'bbc',
          'new york times', 'washington post', 'npr', 'guardian', 'kyodo', 'dpa', 'efe', ' ap ', 'ap.', 'ap,', 'the ap',
          'aljazeera', 'al jazeera', 'axios', 'scientific american', 'science news', 'live science', 'cbs', 'nbc', 'abc news',
          'pbs', 'yonhap', 'xinhua', 'the hill', 'politico', 'time magazine', 'wire services', 'news agencies']


def get(url):
    for i in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=25) as r:
                return r.read().decode('utf-8', 'replace')
        except Exception as e:
            print('retry', url, e, file=sys.stderr)
            time.sleep(2)
    return ''


def clean(s):
    s = re.sub(r'<br\s*/?>', ' ', s)
    s = html.unescape(re.sub(r'<[^>]+>', '', s))
    return re.sub(r'\s+', ' ', s.replace('\u00a0', ' ')).strip()


def parse(url, page, zone):
    t = re.search(r'<h1[^>]*>(.*?)</h1>', page, re.S)
    title = clean(t.group(1)) if t else ''
    d = re.search(r'<time[^>]*datetime="([^"]+)"', page)
    mp3s = re.findall(r'https://voa-audio[^"\'\s]+?\.mp3', page)
    mp3 = next((m for m in mp3s if not m.endswith('_hq.mp3')), mp3s[0] if mp3s else None)
    i = page.find('class="wsw"')
    body = page[i:i + 80000] if i >= 0 else ''
    blocks = re.findall(r'<(p|h2|h3)[^>]*>(.*?)</\1>', body, re.S)
    paras, credits, after_sign = [], [], False
    for tag, inner in blocks:
        txt = clean(inner)
        if not txt or txt == 'No media source currently available':
            continue
        if txt.startswith('___') or txt.startswith('Words in This Story') or txt.startswith('What do you think') or txt == 'Share':
            break
        if re.match(r"^I[’']m [A-Z][a-z]+", txt) or re.match(r"^(And )?I[’']m [A-Z]", txt):
            after_sign = True
            continue
        if after_sign:
            credits.append(txt)
        else:
            paras.append({'h': tag != 'p', 't': txt})
    cred = ' '.join(credits)
    low = ' ' + cred.lower() + ' '
    ok = bool(cred) and not any(b in low for b in BANNED) and ('voa' in low or 'learning english' in low)
    return {'url': url, 'zone': zone, 'title': title, 'date': d.group(1)[:10] if d else '', 'mp3': mp3,
            'paras': paras, 'credits': cred, 'ok': ok}


def main():
    os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work'), exist_ok=True)
    out_file = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work', 'articles.json')
    arts = json.load(open(out_file)) if os.path.exists(out_file) else {}
    links = []
    for z, name in ZONES.items():
        for p in range(P0, PAGES):
            lst = get(f'{BASE}/z/{z}' + (f'?p={p}' if p else ''))
            for href in re.findall(r'href="(/a/[^"]+?/\d+\.html)"', lst):
                if href not in [l for l, _ in links]:
                    links.append((href, name))
            time.sleep(2.0)
    print('links', len(links), file=sys.stderr)
    for n, (href, zone) in enumerate(links):
        url = BASE + href
        if url in arts:
            continue
        page = get(url)
        if not page:
            continue
        arts[url] = parse(url, page, zone)
        if n % 20 == 0:
            json.dump(arts, open(out_file, 'w'), indent=1)
            print(n, len(arts), file=sys.stderr)
        time.sleep(2.0)
    json.dump(arts, open(out_file, 'w'), indent=1)
    ok = [a for a in arts.values() if a['ok'] and a['mp3']]
    print('total', len(arts), 'ok', len(ok), file=sys.stderr)


if __name__ == '__main__':
    main()
