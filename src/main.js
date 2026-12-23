import '@fontsource/barlow/latin-400.css'; import '@fontsource/barlow/latin-500.css'; import '@fontsource/barlow/latin-600.css'; import '@fontsource/barlow/latin-700.css'; import '@fontsource/barlow-condensed/latin-600.css'; import '@fontsource/barlow-condensed/latin-700.css'; import './ui.css';
import { Game } from './game.js';
if (window.deck) document.documentElement.classList.add('deck');
const ok = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })(), app = document.getElementById('app');
if (!ok) app.innerHTML = '<p style="padding:2rem">This game needs WebGL 2, which this browser does not offer. A current Chrome, Edge, Firefox or Safari has it.</p>';
else { const g = new Game(document.getElementById('c'), app); const q = new URLSearchParams(location.search); if (q.has('dev')) window.G = g; g.show = q.has('fps'); g.load().then(() => requestAnimationFrame(g.frame)).catch((e) => { console.error(e); g.ui.fail('Something did not load. Check your connection and reload the page.'); }); }
if (import.meta.env.PROD && !window.deck && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
