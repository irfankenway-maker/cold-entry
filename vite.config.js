import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
const VERSION = process.env.CE_VERSION || JSON.parse(readFileSync('package.json', 'utf8')).version;
// Writes sw.js. The program itself is kept per version; the big models, surfaces and sounds are kept by their contents, so a small update doesn't download 45 MB again.
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(d + '/' + f).isDirectory() ? walk(d + '/' + f) : [d + '/' + f]));
const sw = () => ({
  name: 'sw', apply: 'build', generateBundle(_, bundle) {
    const big = ['public/tex', 'public/data', 'public/basis', 'public/audio'].flatMap(walk).sort(), A = createHash('sha1'); for (const f of big) A.update(f).update(readFileSync(f)); const files = Object.keys(bundle).filter((f) => !f.endsWith('.woff') && !f.includes('basis_transcoder') && f !== 'index.html').map((f) => '/' + f).concat('/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'), h = createHash('sha1').update(VERSION); for (const f of Object.values(bundle)) h.update(f.code ?? f.source ?? '');
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: VERSION }) }); // never kept offline, so a running game can see it change
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const C='cold-app-${h.digest('hex').slice(0, 10)}',D='cold-data-${A.digest('hex').slice(0, 10)}',F=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('cold-')&&n!==C&&n!==D).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname==='/version.json')return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(x=>{if(x.ok&&!x.redirected){const y=x.clone();caches.open(C).then(c=>c.put('/',y));}return x;}).catch(()=>caches.match('/',{ignoreVary:true})));return;}
 if(/^\\/(tex|data|basis|audio)\\//.test(u.pathname)){e.respondWith(caches.open(D).then(c=>c.match(u.pathname,{ignoreVary:true}).then(m=>m||fetch(r).then(x=>{if(x.status===200){const y=x.clone();e.waitUntil(c.put(u.pathname,y).catch(()=>{}));}return x;}))));return;}
 e.respondWith(caches.match(r,{ignoreVary:true}).then(m=>m||fetch(r)));});` });
  },
});
export default defineConfig({ define: { __VERSION__: JSON.stringify(VERSION) }, build: { target: 'esnext', chunkSizeWarningLimit: 1200 }, worker: { format: 'es' }, plugins: [sw()] });
