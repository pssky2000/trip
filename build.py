"""새앱/ 에서 앱에 필요한 것만 docs/ 로 옮긴다(시험과 계획 문서는 빼고). python build.py 버전"""
import json, os, re, shutil, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
ver = sys.argv[1]; src = '../새앱'; out = 'docs'
# 원드라이브가 폴더를 붙잡을 수 있어 폴더는 두고 파일만 지운다
for r, _, fs in os.walk(out):
    for f in fs: os.remove(os.path.join(r, f))
os.makedirs(out, exist_ok=True)
for d in ('css', 'js', 'img'): shutil.copytree(f'{src}/{d}', f'{out}/{d}', dirs_exist_ok=True)
for f in ('manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'start.js'): shutil.copy(f, out)
h = open(f'{src}/index.html', encoding='utf-8').read()
h = h.replace('</head>', f'<meta name="robots" content="noindex"><link rel="manifest" href="manifest.json"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="ver" content="{ver}">\n</head>').replace('</body>', '<script src="start.js" defer></script>\n</body>')
open(f'{out}/index.html', 'w', encoding='utf-8', newline='\n').write(h)
# 새면 안 되는 이름은 공개되지 않는 파일에 따로 둔다. 없으면 멈춘다
NAMES = [re.escape(x) for x in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '새앱_서버', '옮기기', '공개금지_이름.txt'), encoding='utf-8').read().split()]; assert NAMES
bad = re.compile(r'AIza[\w-]{20}|AQ\.[\w-]{20}|1P4X2hf|@gmail|' + '|'.join(NAMES))
files = []
for r, _, fs in os.walk(out):
    for f in fs:
        p = os.path.join(r, f).replace('\\', '/')
        if not f.endswith('.png') and bad.search(open(p, encoding='utf-8').read()): sys.exit('올리면 안 되는 글자: ' + p)
        if not f.endswith('.txt'): files.append('./' + p[len(out) + 1:])
files = ['./'] + sorted(x for x in files if x != './index.html')
open(f'{out}/sw.js', 'w', encoding='utf-8', newline='\n').write(open('sw.tpl.js', encoding='utf-8').read().replace('__VER__', ver).replace('__FILES__', json.dumps(files)))
open(f'{out}/.nojekyll', 'w').close(); print(ver, len(files), '개')
