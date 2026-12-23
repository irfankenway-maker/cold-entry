// The game itself: loads everything, shows the menu over tonight's house, runs the raid and gives it a rating.
import { Stage } from './gfx/stage.js';
import { Cast } from './gfx/people.js';
import { Hands } from './gfx/hands.js';
import { Fx } from './gfx/fx.js';
import { View } from './view.js';
import { Baker } from './light/baker.js';
import { plan } from './house/plan.js';
import { solids, World } from './house/solid.js';
import { Raid } from './sim/raid.js';
import { LEVELS, rate } from './sim/rules.js';
import { Sound } from './audio.js';
import { Input, rest } from './input.js';
import { UI } from './ui.js';
import { Pace } from './pace.js';
import { pad, poll, rumble } from './pad.js';
import { save, prof, store } from './save.js';
import { watchUpdates, upd } from './update.js';
import { OPEN, MOODS, ORDERS, earn, job, nextSeed, orderDone, orderText, rankAt, street } from './career.js';
const TIERS = { low: { px: [480, 620], start: 560, aa: 0, sh: 512 }, mid: { px: [600, 800], start: 720, aa: 2, sh: 1024 }, high: { px: [800, 1200], start: 1080, aa: 4, sh: 1024 }, auto: { px: [480, 1080], start: 720, aa: 4, sh: 1024 } };
export class Game {
  constructor(canvas, root) {
    this.c = canvas; this.state = 'load'; this.pace = new Pace(); this.t = 0; this.ui = new UI(root, (a, b) => this.on(a, b)); this.in = new Input(canvas, () => this.pause()); this.ui.input = this.in; this.in.touch(document.getElementById('touch'), document.getElementById('stick')); this.ui.device(); this.au = new Sound(); this.au.onsay = (who, text, secs, side) => this.ui.sub(who, text, secs, side, this.R?.me.yaw || 0); this.gaps = []; this.fps = 0; this.now = 0; this.slowN = this.fineN = 0; this.ceil = 1e9; this.px = 0; this.bench = null;
    const wake = () => { this.au.wake(); this.au.volume(save.set.vol); }; for (const e of ['pointerup', 'keydown', 'click', 'touchend']) addEventListener(e, wake, true); addEventListener('resize', () => this.size()); document.addEventListener('visibilitychange', () => { if (document.hidden) { this.pause(); this.au.hold(true); } else this.au.hold(false); }); watchUpdates(() => this.ui.news());
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.state = 'lost'; this.ui.show('load'); this.ui.fail('The picture stopped. Reload the page to carry on.'); });
  }
  async load() {
    const p = [0, 0, 0], ui = this.ui, W = [32, 14, 1], tell = () => ui.progress(0.9 * (p[0] * W[0] + p[1] * W[1] + p[2]) / 47, 'Loading the house'); const st = (this.st = new Stage(this.c)); this.tier(); this.size(); this.baker = new Baker();
    const snd = this.au.load('/').catch(() => {}); await st.load('/', (k) => { p[0] = k; tell(); }); this.cast = new Cast(); await this.cast.load(st, '/'); p[1] = 1; tell(); this.fx = new Fx(st); await this.fx.load('/'); await snd; p[2] = 1; tell(); this.hands = new Hands(this.cast, st); this.view = new View(st, this.cast, this.fx, this.hands, this.baker); this.view.sound = (k) => { const g = this.R.me.G.k, q = { out: ['magout', 0.4], in: ['magin', 0.5], bolt: [g === 'pistol' ? 'slide' : 'bolt', 0.5] }[k]; if (q) this.au.play(q[0], { g: q[1], wet: 0.15, same: 1, rate: g === 'pistol' ? 1.14 : g === 'smg' ? 1.06 : 1 }); };
    this.view.on = (k, q) => this.au.play(k === 'clank' ? 'drop' : k === 'slam' ? 'bang' : 'fall', { at: [q.x, q.y + 0.05, q.z], g: k === 'slam' ? 1 : 0.35 + Math.min(1, q.k || 0.6) * 0.5, ref: k === 'slam' ? 3.5 : 2, floor: 1 }); this.fx.ontink = (q, k, kind) => this.au.play(kind === 2 ? 'hull' : 'brass', { at: [q.x, q.y, q.z], g: (kind === 2 ? 0.3 : 0.12) * (k ?? 1), ref: 1 }); this.settings(); ui.progress(0.92, 'Lighting the rooms'); await this.house(this.seed()); await this.warm(); ui.progress(1); this.menu();
  }
  get rank() { return save.mode === 'free' ? 1e9 : rankAt(prof().xp); }
  // Tonight's house. The career and Free Play each remember their own.
  seed(fresh) { const p = prof(); if (!p.seed || fresh) { let s = p.seed; for (let i = 0; i < 9 && s === p.seed; i++) s = nextSeed(Math.min(this.rank, 99), save.mode === 'free' ? p.size : 'any'); p.seed = s; p.done = 0; p.job = null; store(); } if (!p.job) p.job = job(p.seed, this.rank); return p.seed; }
  // What waits in there: the mood, the extra order and how many more men than usual.
  get job() { const p = prof(), free = save.mode === 'free', mood = free ? p.mood : p.job?.mood || 'normal', L = LEVELS[save.set.level]; return { mood, order: free ? null : p.job?.order, more: Math.max(-2, L.extra + (save.set.team ? L.more : 0) + (MOODS[mood].more || 0) + (free ? p.men : 0)) }; }
  // A new house: build it, light it, put people in it.
  async house(seed) {
    const J = this.job, h = (this.h = plan(seed, { level: J.more, mood: J.mood })); h.street = street(seed); for (const d of h.doors) d.open0 = d.open; for (const l of h.lamps) l.on0 = l.on; await new Promise((r) => setTimeout(r)); this.st.setHouse(h); const plain = JSON.parse(JSON.stringify(h)); const m = await this.baker.bake(plain, [...h.doors.map((d) => d.open), ...h.windows.map(() => 0)], [...h.lamps.map((l) => (l.on ? 1 : 0)), 1, 1, 1]); this.st.setLight(m); this.fresh = true; this.people();
  }
  // Puts the house back as it was and fills it for the chosen difficulty and mood.
  people() {
    const h = this.h, st = this.st, J = this.job, q = plan(h.seed0 ?? h.seed, { level: J.more, mood: J.mood }); h.people = q.people; h.mood = q.mood; q.lamps.forEach((l, i) => { h.lamps[i].on0 = l.on; }); if (!this.fresh) { st.mend(); for (const d of h.doors) { d.open = d.open0; d.off = false; if (d.kind !== 'arch') st.turn(d.id, d.open); } for (const l of h.lamps) { l.on = l.on0; l.broken = false; } st.world = new World(solids(h)); st.on = null; this.baker.ask([...h.doors.map((d) => d.open), ...h.windows.map(() => 0)], [...h.lamps.map((l) => (l.on ? 1 : 0)), 1, 1, 1]); } this.fresh = false; this.R = new Raid(h, { level: save.set.level, team: save.set.team, world: st.world, salt: 1 + Math.floor(Math.random() * 1e6), kit: structuredClone(this.ui.brief.kit) }); this.view.start(this.R); this.used = false; this.shot = null; this.ui.brief.draw(h, J);
  }
  // Prepares every kind of drawing once, so nothing stutters the first time it appears.
  async warm() { const st = this.st, P = this.R.me, k = st.U; st.hold?.(); try { await st.r.compileAsync(st.scene, st.cam); } catch { /* it will do so on the way */ } for (const [n, t] of [[true, false], [false, true]]) { P.nvg = n; P.ir = true; P.torch = t; this.view.frame(0.016, true); } for (const main of ['smg', 'shotgun']) { const k = structuredClone(P.kit); k.main = main; k.fit[main].paint = 'olive'; this.hands.equip(k, 0); try { await st.r.compileAsync(st.scene, st.cam); } catch { /* the same */ } this.view.frame(0.016, true); this.hands.use(1); this.view.frame(0.016, true); } this.hands.equip(P.kit, 0); this.hands.w.away = 1; this.fx.warm?.(st.cam); st.render(0.016); P.nvg = true; P.torch = false; void k; st.post.first = true; }
  tier() { const q = TIERS[save.set.quality] || TIERS.auto, st = this.st; this.q = q; this.px = this.px && save.set.quality === 'auto' ? this.px : q.start; if (st.sh !== q.sh) st.shadow(q.sh); st.samples = q.aa; this.ceil = 1e9; }
  size() { const st = this.st; if (!st) return; const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2, 1200 / h), H = Math.round(h * d); st.scale = Math.min(1, this.px / H); st.size(Math.round(w * d), H); st.post.first = true; }
  settings(k) {
    const S = save.set, E = this.st?.post.end.uniforms; if (k === 'quality') { this.px = 0; this.tier(); this.size(); } if (E) { S.phos === 'white' ? E.uPhos.value.set(0.74, 0.92, 1) : E.uPhos.value.set(0.55, 1, 0.62); } if (this.view) { this.view.fov = S.fov; this.view.gain = S.bright; this.view.soft = S.soft; } if (this.fx) this.fx.gore = S.blood; this.au.volume(S.vol);
  }
  on(a, b) {
    if (a === 'tick') this.au.play('tick', { ui: 1, g: 0.6, same: 1 }); else if (a === 'no') this.au.play('dry', { ui: 1, g: 0.4 }); else if (a === 'rank') this.au.play('ok', { ui: 1, g: 0.8 }); else if (a === 'set') this.settings(b); else if (a === 'mode') { this.ui.title(); if (this.h.seed === this.seed()) this.people(); } else if (a === 'play') { if (this.h.seed === this.seed()) this.ui.open(); else this.next(true, true); } else if (a === 'level') { this.ui.brief.draw(this.h, this.job); clearTimeout(this.lvT); this.lvT = setTimeout(() => { if (this.state === 'title') this.people(); }, 250); } else if (a === 'start') this.start(); else if (a === 'other' || a === 'next') this.next(true); else if (a === 'again') { this.people(); this.start(); } else if (a === 'resume') this.resume(); else if (a === 'menu') { if (this.state === 'raid' || this.state === 'pause') this.leave(); this.menu(true); } else if (a === 'update') this.update(); else if (a === 'test') this.test();
  }
  // Another house. brief: go on to the page where you pick what to carry. same: the one that was waiting, for example after changing between the career and Free Play.
  async next(brief, same) { if (this.busy) return; this.busy = true; const s = this.seed(brief && !same); this.state = 'busy'; this.ui.busy(same ? 'Your house' : 'A new house', 'Looking at the floor plan'); await new Promise((r) => setTimeout(r, 380)); try { await this.house(s); } finally { this.busy = false; } this.menu(); if (brief) this.ui.open(); }
  menu(again) { if (again && this.used) this.people(); this.state = 'title'; this.view.fade = 0; this.st.post.first = true; this.ui.show('title'); document.exitPointerLock?.(); }
  start() {
    if (this.used || JSON.stringify(this.R.me.kit) !== JSON.stringify(this.ui.brief.kit)) this.people(); this.used = true; this.view.throw_ = 1; const r = this.R; this.state = 'raid'; this.t = 0; this.endT = 0; this.view.fade = 0; this.st.post.first = true; this.ui.clearHud(); this.ui.show('hud'); this.in.start(r.me.yaw); this.in.live = true; this.au.play('ok', { ui: 1, g: 0.6 }); this.wantLock = true; if (this.in.dev === 'keys') this.in.lock(); if (this.in.dev === 'touch') this.full(); if (!this.bench) { prof().raids++; store(); } this.told = {}; this.order = this.job.order;
    const K = (k) => this.ui.key(k), touch = this.in.dev === 'touch'; if (!this.bench) { setTimeout(() => { if (this.R === r && this.state === 'raid') this.au.radio('go'); }, 1100); this.ui.tip('front', touch ? 'Walk to the front door. Hold the button to pick the lock quietly, or kick it in' : `Walk to the front door. Hold ${K('use')} to pick the lock quietly, or press ${K('kick')} to kick it in`, 8); if (this.order) this.ui.note(`Extra order: ${orderText(this.order, r.h.rooms.length, save.set.team)}`, 5); }
  }
  full() { const e = document.documentElement; if (!document.fullscreenElement && e.requestFullscreen) e.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); }
  leave() { prof().streak = 0; store(); this.in.live = false; }
  // Where the menu picture is taken from: the front door sits to the right of the menu.
  frontCam() { const F = this.R.front, x = F.x - 5, z = -6.4; return [x, 1.0, z, Math.atan2(F.x - x, -z) + 0.43, 0.12]; }
  pause() { if (this.state !== 'raid' || this.R.done) return; if (this.bench) { this.testEnd(true); return; } this.state = 'pause'; this.in.live = false; this.in.clear(); document.exitPointerLock?.(); const r = this.R; document.querySelector('#pause .info').textContent = `${r.h.street}. ${r.h.rooms.length - r.roomsLeft().length} of ${r.h.rooms.length} rooms checked.${this.order ? ` Extra order: ${orderText(this.order, r.h.rooms.length, save.set.team)}` : ''}`; this.ui.show('pause'); this.au.tvStop(); }
  resume() { if (this.state !== 'pause') return; this.state = 'raid'; this.in.clear(); this.in.live = true; this.ui.show('hud'); if (this.in.dev === 'keys') this.in.lock(); this.last = 0; }
  update() { this.ui.busy('Updating', 'This takes a moment'); const go = () => location.reload(); navigator.serviceWorker?.getRegistration().then((r) => r?.update()).then(() => setTimeout(go, 600)).catch(go); if (!navigator.serviceWorker) go(); }
  // What just happened: tell the picture, the ears, the screen and the hands.
  events(r) {
    for (const [k, o] of r.take()) {
      this.view.event(k, o); this.au.event(k, o, r); const ui = this.ui, K = (q) => ui.key(q), touch = this.in.dev === 'touch', P = r.me; if (k === 'kick') { this.in.yaw += o.side; this.in.pitch += o.up; } else if (k === 'shot' && o.who === 'me') o.k === 'shotgun' ? rumble(0.95, 0.7, 150) : rumble(o.can ? 0.3 : 0.45, 0.5, 60); else if (k === 'pump') rumble(0.1, 0.35, 70); else if (k === 'hurt') { rumble(1, 0.8, 260); const a = Math.atan2(-o.dir[0], -o.dir[2]) - P.yaw; ui.hitFrom(-a); } else if (k === 'bash') rumble(0.8, 0.4, 140); else if (k === 'boom' || k === 'flash') { const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < 9) rumble(1 - d / 12, 0.8 - d / 14, k === 'boom' ? 420 : 260); }

      if (this.bench) continue;
      if (k === 'entered') { ui.tipDone('front'); if (r.loud && P.z < 0.1) this.au.radio('loud'); ui.tip('nvg', touch ? 'Goggles and lamp are at the top right. Your lamp can only be seen by you while the goggles are on' : `${K('nvg')} goggles, ${K('light')} lamp. With goggles on, only you can see your lamp`, 8); ui.tip('quiet', 'Look into every room. Slow is quiet', 5); }
      else if (k === 'mistake') { if (o.kind !== 'team') setTimeout(() => this.au.radio(o.kind === 'calm' ? 'mistake' : 'gave'), 700); } else if (k === 'die' || k === 'tied') { if (o.p.armed && r.left() === 0 && r.roomsLeft().length && !this.told.rooms) { this.told.rooms = 1; setTimeout(() => { if (this.state === 'raid' && !r.done) this.au.radio('rooms'); }, 1500); } } else if (k === 'dead') setTimeout(() => this.au.radio('down'), 1300);
      else if (k === 'door' && o.D === r.front && !this.told.door) { this.told.door = 1; ui.tipDone('front'); } else if (k === 'say' && (o.k === 'yield' || o.k === 'plead')) ui.tip('tie', touch ? 'Hands up. Keep aiming, shout until they lie down, then hold the button to tie them' : `Hands up. Keep aiming, ${K('shout')} until they lie down, then hold ${K('use')} to tie them`, 7); else if (k === 'dry') { if (P.at === 0) ui.tip('pistol', touch ? 'Empty. The button with two arrows takes out your pistol, faster than reloading' : `Empty. ${K('swap')} takes out your pistol, faster than ${K('reload')} to reload`, 5); } else if (k === 'planted') { ui.tipDone('charge'); ui.tip('boom', touch ? 'Step to the side, then tap Set it off' : `Step to the side, then ${K('charge')} sets it off`, 6); } else if (k === 'mate' && o.kind === 'down' && !o.p.spent) ui.tip('patch', touch ? `${o.p.name} is down. Go there and hold the button to patch them up` : `${o.p.name} is down. Go there and hold ${K('use')} to patch them up`, 7); else if (k === 'end') this.finish(r, o);
      if (k === 'entered') { ui.tip('flash', touch ? 'Tap Flash to throw a flashbang into a room before you go in. Look away from it' : `${K('flash')} throws a flashbang into a room before you go in. Look away from it`, 6); if (r.team) ui.tip('crew', 'Your team clears rooms by itself. They wait for you at the stairs', 6); }
    }
    if (!this.bench && r.me.plant && r.time > 25) this.ui.tip('charge', touch0(this) ? 'Hold Door charge to stick one on, then set it off from the side' : `Hold ${this.ui.key('charge')} at a shut door to stick a charge on it`, 6);
    if (!this.bench && !this.told.see && this.view.st.seen) for (const p of r.people) if (!p.dead && p.eyes && p.mode !== 'fight' && r.pointed(p, 0.3)) { const h = r.me.head(); if (r.clear(...h, ...p.eyes)) { this.told.see = 1; this.ui.tip('shout', touch0(this) ? 'Tap Shout and they may give up' : `${this.ui.key('shout')} to shout. They may give up`, 5); break; } }
  }
  finish(r, o) {
    if (this.bench) { this.testEnd(); return; } const p = prof(), S = r.score, res = rate(S), old = p.best[r.level], best = o.won && (!old || res.total > old.total), order = this.order ? { done: o.won && orderDone(this.order, S), text: orderText(this.order, S.rooms, save.set.team) } : null; if (o.won) { p.cleared++; p.streak++; if (order?.done) p.orders++; } else p.streak = 0; p.tied += S.tied; if (best) p.best[r.level] = { total: res.total, grade: res.grade };
    let gain = null; if (save.mode === 'career') { const E = earn(res, { won: o.won, order: this.order, done: order?.done, twice: p.done === this.seed() }), from = p.xp; p.xp += E.sum; const a = rankAt(from), b = rankAt(p.xp); gain = { ...E, from, to: p.xp, opened: OPEN.filter((q) => q.r > a && q.r <= b) }; if (o.won) p.done = p.seed; } if (order) order.text += order.done ? ` +${ORDERS[this.order].pay}` : ''; store(); this.res = [res, best && !!old, order, gain]; this.endT = o.won ? 2.6 : 3.4; if (o.won) this.au.radio('clear');
  }
  // One refresh of the screen.
  frame = (t) => {
    requestAnimationFrame(this.frame); if (this.state === 'lost' || this.state === 'load' || this.skip) return; if (!this.pace.wants(t, save.set.limit)) return; const real = this.last ? (t - this.last) / 1000 : 1 / 60; this.last = t; const dt = Math.min(real, 0.1); poll(); this.ui.nav(); this.watch(real, dt); const v = this.view, P = this.R.me;
    if (this.state === 'title') { this.t += dt; v.fade = Math.min(1, v.fade + dt * 1.6); const c = this.shot || (this.shot = this.frontCam()), a = Math.sin(this.t * 0.07) * 0.5; const B = this.ui.top === 'brief' ? this.ui.brief.show() : null; if (B) this.hands.equip(B.kit, B.i & 1); v.outside(dt, c[0] + (B ? 0 : a), c[1], c[2], c[3] - (B ? 0.1 : a * 0.06), B ? 0.46 : c[4], B); this.au.frame(dt, null); return; }
    if (this.state === 'busy' || this.state === 'pause' || this.state === 'end') { if (this.state === 'end') { v.frame(dt, true); this.au.frame(dt, this.R, this.st); } return; }
    // the raid
    const r = this.R; v.fade = Math.min(1, v.fade + dt * 1.4); let I = this.bench ? this.bench.bot.input(dt) : this.in.read(dt, r); v.look = this.bench ? { dx: 0, dy: 0 } : { dx: this.in.dx, dy: this.in.dy }; const n = Math.max(1, Math.ceil(dt / (1 / 59))); for (let i = 0; i < n; i++) { if (!r.done) r.step(dt / n, I); else r.time += dt / n; I = rest(I); if (this.bench) I = i + 1 < n ? this.bench.bot.input(dt / n) : I; } this.events(r); if (this.bench) this.bench.t += dt; v.frame(dt, true); this.au.frame(dt, r, this.st); this.au.frameWork(P); this.ui.tick(dt); this.ui.hud(r, this.show ? `${this.fps} fps, ${this.px}p` : undefined);
    if (this.bench) { this.bench.g.push(real * 1000); if (this.bench.t > 20) this.testEnd(); } else if (r.done) { this.endT -= dt; if (this.endT <= 0) { this.state = 'end'; this.in.live = false; document.exitPointerLock?.(); this.ui.end(this.res[0], r, ...this.res.slice(1)); this.au.play('grade', { ui: 1, g: 0.8 }); } }
  };
  // Keeps the picture smooth: fewer pixels when frames come late, more again when there is room.
  watch(real, dt) {
    this.gaps.push(real); this.now += dt; if (this.now < 0.8) return; const g = this.gaps.sort((a, b) => a - b), mid = g[g.length >> 1], hi = g[Math.floor(g.length * 0.85)]; this.fps = Math.round(g.length / g.reduce((a, b) => a + b, 0)); this.gaps = []; this.now = 0; if (save.set.quality !== 'auto' || document.hidden || this.state === 'busy') return; const want = 1 / Math.min(save.set.limit, this.pace.hz || 60), q = this.q; if (mid > want * 1.13 || hi > want * 1.6) { this.slowN++; this.fineN = 0; } else { this.fineN++; this.slowN = 0; }
    const top = Math.min(q.px[1], Math.round(innerHeight * Math.min(devicePixelRatio || 1, 2, 1200 / innerHeight))); if (this.slowN >= 2 && this.px > q.px[0]) { this.ceil = this.px; this.ceilAt = performance.now(); this.px = Math.max(q.px[0], Math.round((this.px * (mid > want * 1.6 ? 0.72 : 0.86)) / 20) * 20); this.slowN = 0; this.aa(); this.size(); } else if (this.fineN >= 8 && this.px < top) { const n = Math.min(top, Math.round((this.px * 1.12) / 20) * 20); this.fineN = 0; if (n < this.ceil || performance.now() - this.ceilAt > 9e4) { this.px = n; this.aa(); this.size(); } }
  }
  aa() { const st = this.st, n = this.px < 560 ? 2 : 4; if (save.set.quality === 'auto') st.samples = n; }
  // Plays by itself and counts how smooth it was.
  async test() { const { Bot } = await import('./bot.js'); this.people(); this.R.god = true; this.bench = { t: 0, g: [], bot: new Bot(this.R, { quiet: false }) }; this.start(); this.in.live = true; }
  testEnd(stop) { const b = this.bench; this.bench = null; this.in.live = false; this.people(); this.menu(); this.ui.push('settings'); if (stop) return; const g = b.g.slice(10).sort((a, c) => a - c), avg = 1000 / (g.reduce((a, c) => a + c, 0) / g.length), slow = 1000 / g[Math.floor(g.length * 0.99)]; this.last1 = { avg, slow, px: this.px, n: g.length }; this.ui.result(`<p><b class="cond" style="font-size:2.6rem">${Math.round(avg)} pictures a second</b></p><p>The slowest moments ran at ${Math.round(slow)}. The picture was ${this.px} lines high, with a limit of ${save.set.limit} on a ${this.pace.hz || '?'} Hz screen.</p><p style="color:var(--soft)">${navigator.userAgent.replace(/^.*?\((.*?)\).*$/, '$1')}. A picture of this page helps to tune the game for your device.</p>`); }
}
const touch0 = (g) => g.in.dev === 'touch';
export { pad, upd };
