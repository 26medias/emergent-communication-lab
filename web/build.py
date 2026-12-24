"""Make a small, allowlisted public site while keeping both offline builds intact."""
from html import escape
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'dist'
BASE = 'https://signal-reef.leap-forward.ca'
REPO = 'https://github.com/26medias/signal-reef'

PAGES = [
    ('Signal Reef.html', 'index.html', 'Signal Reef · A language puzzle',
     'Learn an invented language from four examples. Match calls to sea creatures, recover missing pulses and send your own reply.',
     'results/reef.png', 'reef.png'),
    ('First Light.html', 'first-light.html', 'First Light · Signal Reef',
     'Run two tiny neural teams in your browser. Send them unfamiliar creatures, block a pulse or swap the listeners.',
     'dawn/results/screen.png', 'first-light.png'),
]
EXPECTED = {'404.html', 'index.html', 'first-light.html', 'reef.png', 'first-light.png', 'reef.svg'}


def once(text, needle, value):
    if text.count(needle) != 1:
        raise ValueError('Unexpected offline template for ' + needle)
    return text.replace(needle, value, 1)


def page(src, name, title, description, preview, thumbnail):
    data = (ROOT/src).read_text()
    home = name == 'index.html'
    url = BASE + ('/' if home else '/'+name)
    target = 'first-light.html' if home else 'index.html'
    caption = 'First Light' if home else 'Play puzzle'
    report = REPO if home else REPO + '/tree/main/dawn'
    meta = f'''<title>{escape(title)}</title>
<meta name="description" content="{escape(description)}">
<link rel="canonical" href="{url}">
<link rel="icon" href="reef.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(description)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}/{thumbnail}">
<meta name="twitter:card" content="summary_large_image">'''
    prefix, rest = data.split('<title>',1)
    data = prefix + meta + rest.split('</title>',1)[1]
    css = (ROOT/'web/site.css').read_text()
    data = once(data, '</style>', css + '\n</style>')
    # Use a separate tab for source links so readers can resume a blind test.
    links = f'<p class="source"><a href="{report}" rel="noopener noreferrer" target="_blank">Research, code and data on GitHub ↗</a></p>'
    navigation = f'<a class="switch" href="{target}">{caption}</a>'
    if home:
        data = once(data,'<button data-action="lab" id="labButton">',
                    '<button data-action="lab" aria-label="Research" title="Research" id="labButton">')
        data = once(data,'<button data-action="help"', navigation+'<button data-action="help"')
        data = once(data,'<details><summary>What do the radios do?',links+'<details><summary>What do the radios do?')
        data = once(data,'Nothing is sent anywhere.', 'Your answers stay in this tab.')
    else:
        data = once(data,'<button id="study">','<button id="study" aria-label="Results" title="Results">')
        data = once(data,'<button id="about"',navigation+'<button id="about"')
        data = once(data,'<p>All results are simulations',links+'<p>All results are simulations')
    (DEST/name).write_text(data)
    shutil.copyfile(ROOT/preview,DEST/thumbnail)


def build():
    DEST.mkdir(exist_ok=True)
    if any(p.name not in EXPECTED or not p.is_file() or p.is_symlink() for p in DEST.iterdir()):
        raise ValueError('Unexpected files in deployment directory')
    for args in PAGES:
        page(*args)
    for name in ('404.html', 'reef.svg'):
        shutil.copyfile(ROOT/'web'/name, DEST/name)
    assert {p.name for p in DEST.iterdir()} == EXPECTED
    print('Ready to serve:', *sorted(EXPECTED))


if __name__=='__main__':
    build()
