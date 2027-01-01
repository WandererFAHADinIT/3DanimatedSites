import Lenis from 'lenis';
const CHAPTERS = 8;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
const mobile = coarse || innerWidth < 760;

const CH_NAMES = ['The Gate', 'The Vault', 'Ember Shrine', 'Tidal Archive', 'Sakura Static', 'Exhibition', 'The Drop', 'Moonrise'];
const CH_ACCENT = ['#ff3d2e', '#ffb648', '#ff3d2e', '#43e0dc', '#ff8fbf', '#b9a8ff', '#ffb648', '#ff8fbf'];
const LINGER = 0.8; // 0..1 — camera settles at each chapter's anchor while its copy peaks

// ------------------------------------------------------------------ loader
const loader = { pct: 0, target: 12 };
const pctEl = $('#loaderPct'), barEl = $('#loaderBar');
(function tickLoader() {
  loader.pct += (loader.target - loader.pct) * 0.08;
  pctEl.textContent = String(Math.round(loader.pct)).padStart(2, '0');
  barEl.style.transform = `scaleX(${loader.pct / 100})`;
  if (loader.pct < 99.5) requestAnimationFrame(tickLoader);
})();

async function fontsReady() {
  const sample = '星守狐火潮騒桜雨月影夜行明け限定七號';
  const jobs = [
    document.fonts.load('800 40px Syne'),
    document.fonts.load('800 40px "Shippori Mincho B1"', sample),
    document.fonts.load('700 20px "Space Mono"'),
  ];
  await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 3500))]);
}

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

// ------------------------------------------------------------------ boot
let world = null;
const state = { idx: 0, idxT: 0, exLocal: 0.5, px: 0, py: 0, pxT: 0, pyT: 0 };

(async function boot() {
  await fontsReady();
  loader.target = 45;
  await new Promise(r => setTimeout(r, 30));
  if (hasWebGL()) {
    try {
      const { createWorld } = await import('./world.js');
      world = createWorld($('#world'), { mobile, reduced });
      world.resize(innerWidth, innerHeight);
      loader.target = 80;
      // warm-up frame compiles every shader before the curtain lifts
      world.update(0.016, state);
      await new Promise(r => requestAnimationFrame(r));
    } catch (e) {
      console.error('WebGL world failed, falling back to static art direction', e);
      world = null;
      document.body.classList.add('no-webgl');
    }
  } else document.body.classList.add('no-webgl');
  loader.target = 100;
  setTimeout(() => {
    document.body.classList.add('is-ready');
    document.body.classList.remove('is-loading');
    measure();
    onScroll(window.scrollY);
  }, 550);
  setTimeout(() => $('#loader').remove(), 2000);
  requestAnimationFrame(frame);
})();

// ------------------------------------------------------------------ smooth scroll
const lenis = reduced ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.4 });
if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
else addEventListener('scroll', () => onScroll(scrollY), { passive: true });

// ------------------------------------------------------------------ chapter measurement
const sections = $$('.ch');
let anchors = [], vh = innerHeight, maxScroll = 1, lastW = innerWidth;

function measure() {
  vh = innerHeight;
  maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
  anchors = sections.map((el, i) => {
    const top = el.getBoundingClientRect().top + scrollY;
    const h = el.offsetHeight;
    el._top = top; el._h = h;
    if (i === 0) return 0;
    if (i === sections.length - 1) return maxScroll;
    return top + (h - vh) * 0.5;
  });
}

function scrollToChapter(i) {
  const y = anchors[i] ?? 0;
  closeMenu();
  if (lenis) lenis.scrollTo(y, { duration: Math.min(3.2, 1.2 + Math.abs(i - state.idx) * 0.35), easing: (t) => 1 - Math.pow(1 - t, 4) });
  else scrollTo({ top: y });
}

// stagger index for reveals
sections.forEach(s => $$('.reveal', s).forEach((el, i) => el.style.setProperty('--i', i)));

let current = -1, scrollY0 = 0;
function onScroll(y) {
  scrollY0 = y;
  if (!anchors.length) return;
  // scroll → chapter float (with linger easing between anchors)
  let i = 0;
  while (i < anchors.length - 2 && y > anchors[i + 1]) i++;
  const span = Math.max(1, anchors[i + 1] - anchors[i]);
  const t = clamp((y - anchors[i]) / span, 0, 1);
  state.idxT = i + (t + (smoother(t) - t) * LINGER);

  // reveal states
  sections.forEach((el, k) => {
    const inView = k === sections.length - 1
      ? y + vh > el._top + vh * 0.3
      : y >= el._top - vh * 0.45 && y <= el._top + el._h - vh * 0.7;
    if (inView !== el._in) {
      el._in = inView;
      el.classList.toggle('is-in', inView);
      if (inView && el.id === 'drop') flipBoard();
    }
  });
  const ex = sections[5];
  state.exLocal = clamp((y - ex._top) / Math.max(1, ex._h - vh), 0, 1);
  document.body.classList.toggle('at-foot', y > anchors[anchors.length - 2] + vh * 0.6);
  $('#hudBar').style.transform = `scaleX(${y / maxScroll})`;
}

function setChapter(c) {
  if (c === current) return;
  current = c;
  $$('.rail a').forEach((a, k) => a.classList.toggle('on', k === c));
  $('#hudNum').textContent = String(Math.min(c + 1, 7)).padStart(2, '0');
  $('#hudName').textContent = CH_NAMES[c];
  document.documentElement.style.setProperty('--accent', CH_ACCENT[c]);
}

// ------------------------------------------------------------------ projected UI (tags + hotspots)
const tags = $$('.tag');
const spots = $$('.spot');
function placeProjected() {
  const W = innerWidth, H = innerHeight;
  const narrow = W < 760 || W / H < 0.8;
  const wv = clamp(1 - Math.abs(state.idx - 1) * 1.7, 0, 1);
  tags.forEach(tag => {
    if (!world || wv <= 0.01) { tag.style.opacity = 0; tag.style.pointerEvents = 'none'; return; }
    const p = world.projectVault(tag.dataset.key);
    const tw = tag.offsetWidth;
    const gap = narrow ? 26 : 52, edge = narrow ? 12 : 150;
    let x = p.x * W + gap, y = p.y * H - tag.offsetHeight / 2;
    const flip = x + tw > W - edge;            // no room on the right: hang the tag left of its object
    if (flip) x = Math.max(12, p.x * W - gap - tw);
    tag.classList.toggle('flip', flip);
    tag.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    const o = p.visible ? wv : 0;
    tag.style.opacity = o;
    tag.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
  });
  const sv = clamp(1 - Math.abs(state.idx - 5) * 3, 0, 1);
  spots.forEach(s => {
    if (!world || sv <= 0.01) { s.style.opacity = 0; s.style.pointerEvents = 'none'; return; }
    const p = world.projectSpot(s.dataset.spot);
    s.style.transform = `translate3d(${p.x * W}px, ${p.y * H}px, 0)`;
    s.style.opacity = p.visible ? sv : 0;
    s.style.pointerEvents = sv > 0.5 ? 'auto' : 'none';
  });
}

// ------------------------------------------------------------------ frame loop
let last = performance.now();
const coordsEl = $('#hudCoords');
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  lenis?.raf(now);
  state.idx += (state.idxT - state.idx) * (reduced ? 1 : 1 - Math.exp(-dt * 6));
  state.px += (state.pxT - state.px) * (1 - Math.exp(-dt * 3));
  state.py += (state.pyT - state.py) * (1 - Math.exp(-dt * 3));
  setChapter(clamp(Math.round(state.idx), 0, CHAPTERS - 1));
  if (world) { world.update(dt, state); placeProjected(); }
  coordsEl.textContent = `${(35.0116 - state.idx * 0.0213).toFixed(4)}° N · ${(135.7681 + state.idx * 0.0377).toFixed(4)}° E`;
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------------ resize (ignore URL-bar-only resizes on touch)
let rT;
addEventListener('resize', () => {
  clearTimeout(rT);
  rT = setTimeout(() => {
    if (coarse && innerWidth === lastW) { measure(); return; }
    lastW = innerWidth;
    world?.resize(innerWidth, innerHeight);
    measure();
    onScroll(lenis ? lenis.scroll : scrollY);
  }, 120);
});
addEventListener('orientationchange', () => setTimeout(() => { world?.resize(innerWidth, innerHeight); measure(); }, 300));

// ------------------------------------------------------------------ pointer parallax + cursor
const cursor = $('#cursor');
let cx = innerWidth / 2, cy = innerHeight / 2, mx = cx, my = cy;
if (!coarse) {
  addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    if (!reduced) { state.pxT = (e.clientX / innerWidth - 0.5) * 2; state.pyT = (e.clientY / innerHeight - 0.5) * 2; }
    const hot = e.target.closest('a, button, input, .tag');
    cursor.classList.toggle('is-hover', !!hot);
    cursor.classList.toggle('is-drag', !hot && !!e.target.closest('#exStage'));
  });
  (function moveCursor() {
    cx += (mx - cx) * 0.2; cy += (my - cy) * 0.2;
    cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    requestAnimationFrame(moveCursor);
  })();
}

// ------------------------------------------------------------------ navigation + menu
const menuBtn = $('#menuBtn'), menu = $('#menu');
function closeMenu() {
  document.body.classList.remove('menu-open');
  menuBtn.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-hidden', 'true');
  lenis?.start();
}
menuBtn.addEventListener('click', () => {
  const open = !document.body.classList.contains('menu-open');
  if (!open) return closeMenu();
  document.body.classList.add('menu-open');
  menuBtn.setAttribute('aria-expanded', 'true');
  menu.setAttribute('aria-hidden', 'false');
  lenis?.stop();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
$$('[data-goto]').forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); scrollToChapter(+a.dataset.goto); }));

// ------------------------------------------------------------------ collection (visual-only bag)
let bag = 0;
const toastEl = $('#toast');
let toastT;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('show'), 2200);
}
function addToBag(name) {
  bag++;
  const c = $('#bagCount');
  c.textContent = bag;
  c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  toast(`✦ ${name} — added to your collection`);
}
tags.forEach(t => t.addEventListener('click', () => { t.classList.add('added'); addToBag(t.dataset.name); }));
$$('[data-add]').forEach(b => b.addEventListener('click', () => addToBag(b.dataset.add)));
$$('.col-list li').forEach(li => li.addEventListener('click', () => addToBag($('b', li).textContent)));
$('#bagBtn').addEventListener('click', () => toast(bag ? `${bag} piece${bag > 1 ? 's' : ''} reserved for Drop 07` : 'Your collection is empty — start in the Vault'));
$$('.sizes button').forEach(b => b.addEventListener('click', () => { $$('.sizes button').forEach(x => x.classList.toggle('on', x === b)); }));

// ------------------------------------------------------------------ exhibition: drag to rotate, colourways, hotspots
const exStage = $('#exStage');
let drag = null;
exStage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button, a') || !world) return;
  drag = { x: e.clientX, t: performance.now() };
  exStage.classList.add('dragging');
});
addEventListener('pointermove', (e) => {
  if (!drag || !world) return;
  const dx = e.clientX - drag.x, now = performance.now();
  world.ex.rot += dx * 0.011;
  world.ex.vel = (dx * 0.011) / Math.max(0.008, (now - drag.t) / 1000) * 0.6;
  drag.x = e.clientX; drag.t = now;
});
const endDrag = () => { drag = null; exStage.classList.remove('dragging'); };
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);

$$('.sw').forEach(b => b.addEventListener('click', () => {
  $$('.sw').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
  world?.setColorway(b.dataset.cw);
  world?.spin(4);
  const name = { ember: 'Ember', tide: 'Tide', sakura: 'Sakura' }[b.dataset.cw];
  $('[data-add]', exStage).dataset.add = `Kitsune Ronin — ${name} Ed.`;
}));
spots.forEach(s => s.addEventListener('click', () => { spots.forEach(x => x !== s && x.classList.remove('open')); s.classList.toggle('open'); }));

// ------------------------------------------------------------------ the drop: countdown, board, ticket
const DROP = Date.parse('2026-12-07T19:00:00+09:00');
const pad = (n) => String(n).padStart(2, '0');
function tickCountdown() {
  let ms = Math.max(0, DROP - Date.now());
  const d = Math.floor(ms / 864e5); ms -= d * 864e5;
  const h = Math.floor(ms / 36e5); ms -= h * 36e5;
  const m = Math.floor(ms / 6e4); ms -= m * 6e4;
  const s = Math.floor(ms / 1e3);
  const set = (k, v) => $$(`[data-count="${k}"]`).forEach(el => { if (el.textContent !== v) el.textContent = v; });
  set('d', pad(d)); set('h', pad(h)); set('m', pad(m)); set('s', pad(s));
  set('short', DROP > Date.now() ? `${d}d ${pad(h)}h ${pad(m)}m` : 'Departed');
  const jst = new Date(Date.now() + 9 * 36e5);
  $('#boardClock').textContent = `${pad(jst.getUTCHours())}:${pad(jst.getUTCMinutes())} JST`;
}
tickCountdown();
setInterval(tickCountdown, 1000);

function flipBoard() {
  $$('.board-row:not(.th)').forEach((row, r) => [...row.children].forEach((cell, c) => {
    cell.classList.remove('flip'); void cell.offsetWidth;
    cell.style.animationDelay = `${0.25 + r * 0.12 + c * 0.05}s`;
    cell.classList.add('flip');
  }));
}

const waitBtns = $$('.js-waitlist');
waitBtns.forEach(btn => btn.addEventListener('click', () => {
  if (btn.classList.contains('done')) return;
  waitBtns.forEach(b => { b.classList.add('done'); $('span', b).textContent = 'On the platform ✓'; });
  toast('Seat 07-A held — we\'ll send your boarding call');
}));
$('#newsletter').addEventListener('submit', (e) => {
  e.preventDefault();
  $('#nlNote').textContent = 'You\'re on the list — boarding call incoming. ✦';
  e.target.reset();
});
