import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, renameSync, statSync } from 'node:fs';
const VERSION = process.env.CE_VERSION || JSON.parse(readFileSync('package.json', 'utf8')).version;
// Writes sw.js. The program itself is kept per version; the big models, surfaces and sounds have a print of their contents in their names, so an update downloads only the ones that changed and never mixes old with new.
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(d + '/' + f).isDirectory() ? walk(d + '/' + f) : [d + '/' + f]));
const NAMES = Object.fromEntries(['public/tex', 'public/data', 'public/audio', 'public/film'].filter(existsSync).flatMap(walk).sort().map((f) => [f.slice(7), f.slice(7).replace(/(\.[a-z0-9]+)$/, `.${createHash('sha1').update(readFileSync(f)).digest('hex').slice(0, 8)}$1`)]));
// The opening film is never kept offline: it is big, and seen once. No file, no opening.
const FILM = 'film/opening.mp4', film = (built) => (NAMES[FILM] ? '/' + (built ? NAMES[FILM] : FILM) : '');
const sw = () => ({
  name: 'sw', apply: 'build', closeBundle() { for (const [a, b] of Object.entries(NAMES)) renameSync('dist/' + a, 'dist/' + b); }, generateBundle(_, bundle) {
    const keep = Object.values(NAMES).filter((f) => !f.startsWith('film/')).concat(walk('public/basis').map((f) => f.slice(7))).map((f) => '/' + f), files = Object.keys(bundle).filter((f) => !f.endsWith('.woff') && !f.includes('basis_transcoder') && f !== 'index.html').map((f) => '/' + f).concat('/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'), h = createHash('sha1').update(VERSION); for (const f of Object.values(bundle)) h.update(f.code ?? f.source ?? '');
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: VERSION }) }); // never kept offline, so a running game can see it change
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const C='cold-app-${h.digest('hex').slice(0, 10)}',D='cold-data',F=${JSON.stringify(files)},K=${JSON.stringify(keep)};
const old=async()=>{const d=await caches.open(D);for(const n of await caches.keys())if(n.startsWith('cold-')&&n!==C&&n!==D){if(n.startsWith('cold-data')){const c=await caches.open(n);for(const r of await c.keys()){const p=new URL(r.url).pathname;if(K.includes(p)&&!(await d.match(p))){const x=await c.match(r);if(x)await d.put(p,x);}}}await caches.delete(n);}for(const r of await d.keys())if(!K.includes(new URL(r.url).pathname))await d.delete(r);};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(old().catch(()=>{}).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname==='/version.json'||u.pathname.startsWith('/film/'))return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(x=>{if(x.ok&&!x.redirected){const y=x.clone();caches.open(C).then(c=>c.put('/',y));}return x;}).catch(()=>caches.match('/',{ignoreVary:true})));return;}
 if(/^\\/(tex|data|basis|audio)\\//.test(u.pathname)){e.respondWith(caches.open(D).then(c=>c.match(u.pathname,{ignoreVary:true}).then(m=>m||fetch(r).then(x=>{if(x.status===200){const y=x.clone();e.waitUntil(c.put(u.pathname,y).catch(()=>{}));}return x;}))));return;}
 e.respondWith(caches.match(r,{ignoreVary:true}).then(m=>m||fetch(r)));});` });
  },
});
export default defineConfig(({ command }) => ({ define: { __VERSION__: JSON.stringify(VERSION), __FILM__: JSON.stringify(film(command === 'build')), __FILES__: JSON.stringify(command === 'build' ? NAMES : {}) }, build: { target: 'esnext', cssMinify: false, /* the minifier writes "font: 400 96% 1rem" out of font and font-stretch, which no browser reads: the whole menu lost its letters */ chunkSizeWarningLimit: 1200 }, worker: { format: 'es' }, plugins: [sw()] }));
