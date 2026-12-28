"""Compare every page of the new build with the old site: titles, text, pictures (in order), videos, links."""
import os, re, sys, glob
from bs4 import BeautifulSoup
OLD, NEW = sys.argv[1], sys.argv[2]
def norm(t): return re.sub(r'\s+', ' ', t.replace('\u2014', '-')).strip()
def base(u):
    n = os.path.basename(u.split('?')[0])
    n = re.sub(r'-\d+x\d+(\.\w+)$', r'\1', n); n = re.sub(r'-scaled(\.\w+)$', r'\1', n); n = re.sub(r'-\d{3,4}(\.\w+)$', r'\1', n)
    return os.path.splitext(n)[0]
def info(f):
    s = BeautifulSoup(open(f, encoding='utf-8'), 'lxml'); m = s.find('main')
    d = s.find('meta', attrs={'name': 'description'})
    gal = [base(i.get('data-full') or i['src']) for i in sorted(m.select('img[data-album-image]'), key=lambda i: int(i.get('data-index', 0)))]
    other = sorted(base(i['src']) for i in m.select('img:not([data-album-image])') if not i['src'].startswith('data:'))
    links = sorted(os.path.normpath(os.path.join(os.path.dirname(f), a['href'])).split(OLD if f.startswith(OLD) else NEW)[-1] for a in s.select('main a[href], nav a[href], .lang-switcher a[href], .site-title a') if not a['href'].startswith(('http', 'mailto')))
    return {'title': norm(s.title.get_text() if s.title else ''), 'desc': d['content'] if d else '', 'text': norm(m.get_text(' ')),
            'gallery': gal, 'images': other, 'videos': [i['src'] for i in m.select('iframe')], 'links': links,
            'nav': [a.get_text(strip=True) for a in s.select('nav.main-navigation a')]}
same, diff = 0, []
olds = sorted(os.path.relpath(f, OLD) for f in glob.glob(OLD + '/bg/**/index.html', recursive=True) + glob.glob(OLD + '/en/**/index.html', recursive=True))
for rel in olds:
    nf = os.path.join(NEW, rel.replace('-2/index.html', '/index.html'))
    if not os.path.exists(nf): diff.append((rel, 'MISSING in new site')); continue
    a, b = info(os.path.join(OLD, rel)), info(nf)
    probs = []
    for k in ('title', 'desc', 'nav', 'videos', 'images'):
        if a[k] != b[k]: probs.append(f'{k}: {str(a[k])[:150]} -> {str(b[k])[:150]}')
    if a['gallery'] != b['gallery']: probs.append(f'gallery order/content: {a["gallery"][:6]} -> {b["gallery"][:6]}')
    if a['text'] != b['text']:
        import difflib
        sm = difflib.SequenceMatcher(None, a['text'], b['text'])
        ch = [(a['text'][i1:i2], b['text'][j1:j2]) for op, i1, i2, j1, j2 in sm.get_opcodes() if op != 'equal']
        probs.append('text: ' + ' | '.join(f'«{x[:60]}»→«{y[:60]}»' for x, y in ch[:4]))
    if a['links'] != b['links']:
        probs.append(f'links: only old {sorted(set(a["links"]) - set(b["links"]))[:3]} only new {sorted(set(b["links"]) - set(a["links"]))[:3]}')
    if probs: diff.append((rel, '\n      '.join(probs)))
    else: same += 1
print(f'{same} of {len(olds)} pages identical in title, text, pictures, videos and links')
for r, p in diff: print(f'- {r}\n      {p}')
