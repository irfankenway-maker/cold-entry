"""Downloads CC0 scanned surfaces and furniture from Poly Haven. Usage: python tools/fetch.py OUT_DIR textures|models name..."""
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
out, kind, names = sys.argv[1], sys.argv[2], sys.argv[3:]
UA = {'User-Agent': 'asset-fetch/1.0'}
def get(u):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
        except Exception as e: err = e
    raise err
def save(u, p):
    if os.path.exists(p) and os.path.getsize(p): return
    os.makedirs(os.path.dirname(p), exist_ok=True); d = get(u); open(p, 'wb').write(d)
def one(n):
    try:
        f = json.loads(get('https://api.polyhaven.com/files/' + n)); jobs = []
        if kind == 'textures':
            for m, tag in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('arm', 'arm')):
                if m in f: jobs.append((f[m]['1k']['jpg']['url'], f'{out}/{n}_{tag}.jpg'))
                else: print('no', m, n)
        else:
            g = f['gltf']['1k']['gltf']; jobs.append((g['url'], f'{out}/{n}/{n}.gltf'))
            for p, i in g['include'].items(): jobs.append((i['url'], f'{out}/{n}/{p}'))
        for j in jobs: save(*j)
        return n
    except Exception as e: print('FAIL', n, e)
with ThreadPoolExecutor(8) as ex: print(len([x for x in ex.map(one, names) if x]), 'of', len(names))
