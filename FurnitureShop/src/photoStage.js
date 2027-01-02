import { CHAPTERS } from './data.js';

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth01 = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

const parseFocus = (value) => {
  const parts = String(value || '50% 50%')
    .trim()
    .split(/\s+/)
    .map((part) => Number.parseFloat(part));
  return [Number.isFinite(parts[0]) ? parts[0] : 50, Number.isFinite(parts[1]) ? parts[1] : 50];
};

export function createPhotoStage() {
  const root = document.getElementById('photoStage');
  if (!root) throw new Error('Photo stage root missing');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false };
  const layers = [];
  let lastState = null;
  let started = false;

  CHAPTERS.forEach((chapter, index) => {
    const { photo } = chapter;
    const fig = document.createElement('figure');
    fig.className = 'photo-layer';
    fig.dataset.chapter = String(index);
    fig.style.setProperty('--focus', photo.focus);
    fig.style.setProperty('--focus-mobile', photo.focusMobile || photo.focus);

    const picture = document.createElement('picture');
    const source = document.createElement('source');
    source.media = '(max-aspect-ratio: 1/1)';
    source.type = 'image/webp';
    source.dataset.srcset = `/images/${photo.name}-tall.webp`;

    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    img.dataset.wide = `/images/${photo.name}-wide.webp`;
    img.dataset.tall = `/images/${photo.name}-tall.webp`;
    if (index === 0) {
      img.fetchPriority = 'high';
      img.loading = 'eager';
    } else {
      img.loading = 'lazy';
    }

    img.addEventListener('load', () => {
      img.classList.add('is-loaded');
      if (index === 0) startWarmup();
    });
    img.addEventListener('error', () => {
      fig.dataset.failed = 'true';
    });

    picture.append(source, img);
    fig.append(picture);
    root.append(fig);

    layers.push({ fig, img, source, loaded: false, chapter });
  });

  function loadLayer(index) {
    const layer = layers[index];
    if (!layer || layer.loaded) return;
    layer.loaded = true;
    // The source must be in place before the image source is assigned so the
    // browser picks the portrait or landscape file in the same load.
    layer.source.srcset = layer.source.dataset.srcset;
    layer.img.src = layer.img.dataset.wide;
  }

  function warmup() {
    // The hero is the only critical image. The next room is fetched quietly
    // behind the intro, then the rest while the browser is idle.
    [1, 2].forEach(loadLayer);
    const rest = () => {
      for (let i = 3; i < layers.length; i += 1) loadLayer(i);
    };
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(rest, { timeout: 2200 });
    } else {
      window.setTimeout(rest, 1100);
    }
  }

  function startWarmup() {
    if (started) return;
    started = true;
    window.setTimeout(warmup, 420);
  }

  // The first photograph starts immediately; the intro sits over it.
  loadLayer(0);
  window.setTimeout(startWarmup, 1600);

  if (window.matchMedia('(pointer: fine)').matches) {
    pointer.active = true;
    window.addEventListener(
      'pointermove',
      (event) => {
        pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
      },
      { passive: true },
    );
  }

  function update(state, dt) {
    lastState = state;
    const raw = state.rawIndex;
    const rawLocal = state.rawLocal;
    const local = state.local;

    if (pointer.active) {
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 2.6);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 2.6);
    }

    const edge = 0.12;

    layers.forEach((layer, index) => {
      let opacity = 0;
      if (index === raw) {
        opacity = 1;
      } else if (index === raw - 1) {
        opacity = 1 - smooth01(rawLocal / edge);
      } else if (index === raw + 1) {
        opacity = smooth01((rawLocal - (1 - edge)) / edge);
      }

      if (index === 0 && raw === 0) opacity = 1;

      layer.fig.style.opacity = opacity.toFixed(3);
      layer.fig.style.visibility = opacity > 0.002 ? 'visible' : 'hidden';

      if (opacity <= 0.002) return;

      // Only the current and adjacent rooms need their photographs.
      if (index >= raw - 1 && index <= raw + 1) loadLayer(index);

      let p = 0;
      if (index === raw) p = clamp01(local);
      else if (index < raw) p = 1;

      const drift = layer.chapter.photo.drift || [0.6, 0.4];
      const s = reduced ? 1.015 : 1.035 + p * 0.045;
      const tx = reduced ? 0 : (p - 0.5) * drift[0] * 1.7 + pointer.x * 0.34;
      const ty = reduced ? 0 : (p - 0.5) * drift[1] * 1.7 + pointer.y * 0.3;

      layer.transform = { s, tx, ty };
      layer.img.style.transform = `scale(${s.toFixed(4)}) translate3d(${tx.toFixed(3)}%, ${ty.toFixed(3)}%, 0)`;
    });
  }

  function project(u, v) {
    if (!lastState) return null;
    const index = lastState.rawIndex;
    const layer = layers[index];
    if (!layer || !layer.img.naturalWidth) return null;

    const isPortrait = window.matchMedia('(max-aspect-ratio: 1/1)').matches;
    const { focus, focusMobile } = layer.chapter.photo;
    const [fx, fy] = parseFocus(isPortrait ? focusMobile : focus);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const iw = layer.img.naturalWidth;
    const ih = layer.img.naturalHeight;
    const cover = Math.max(vw / iw, vh / ih);
    const dw = iw * cover;
    const dh = ih * cover;
    const bx = -(dw - vw) * (fx / 100);
    const by = -(dh - vh) * (fy / 100);

    return {
      x: bx + u * dw,
      y: by + v * dh,
      width: dw,
      height: dh,
    };
  }

  return { update, project, pointer, reduced };
}
