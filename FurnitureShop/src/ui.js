import { CHAPTERS, HOTSPOTS, INTERACTIVE_MATERIALS } from './data.js';

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth01 = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

export function createUI({ stage, journey }) {
  const root = document.documentElement;
  const sections = [...document.querySelectorAll('.chapter[data-chapter]')].sort(
    (a, b) => Number(a.dataset.chapter) - Number(b.dataset.chapter),
  );
  const overlays = sections.map((s) => s.querySelector('.chapter__overlay'));
  const rail = document.getElementById('rail');
  const locatorIndex = document.querySelector('.locator__index');
  const locatorName = document.querySelector('.locator__name');
  const progressBar = document.querySelector('.progress span');
  const hotspotsRoot = document.getElementById('hotspots');
  const menu = document.getElementById('menu');
  const menuToggle = document.querySelector('.menu-toggle');
  const menuClose = document.querySelector('.menu__close');
  const intro = document.getElementById('intro');

  /* ------------------------------------------------------------------ rail */

  if (rail) {
    rail.innerHTML = CHAPTERS.map(
      (c, i) => `
        <a href="#${c.id}" data-goto="${i}" aria-label="${c.num} — ${c.label}">
          <span class="rail__label">${c.label}</span>
          <span class="rail__tick"></span>
          <span class="rail__num">${c.num}</span>
        </a>`,
    ).join('');
  }
  const railLinks = rail ? [...rail.querySelectorAll('a')] : [];

  /* -------------------------------------------------------------- hotspots */

  const hotspots = HOTSPOTS.map((anchor) => {
    const el = document.createElement('div');
    el.className = 'hotspot';
    el.innerHTML = `
      <span class="hotspot__dot"></span>
      <span class="hotspot__rule"></span>
      <span class="hotspot__text">
        <span class="hotspot__index">${anchor.index}</span>
        <span class="hotspot__title">${anchor.title}</span>
        <span class="hotspot__meta">${anchor.meta}</span>
      </span>`;
    hotspotsRoot.appendChild(el);
    return { ...anchor, el };
  });

  /* -------------------------------------------------------------- swatches */

  const swatches = [...document.querySelectorAll('.swatch')];
  const upholsteryNote = document.getElementById('upholsteryNote');

  function setUpholsteryNote(id) {
    const material = INTERACTIVE_MATERIALS.find((m) => m.id === id);
    if (!material || !upholsteryNote) return;
    upholsteryNote.innerHTML = `
      <span class="upholstery-note__chip" style="--chip: ${material.swatch}"></span>
      <span><strong>${material.name}</strong> — ${material.note}. Shown in the ivory edition; made to order in all four finishes.</span>`;
  }

  swatches.forEach((button) => {
    button.addEventListener('click', () => {
      swatches.forEach((b) => {
        const active = b === button;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      setUpholsteryNote(button.dataset.material);
    });
  });
  setUpholsteryNote('ivory');

  /* ------------------------------------------------------------------ menu */

  function setMenu(open) {
    if (!menu || !menuToggle) return;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  }

  menuToggle?.addEventListener('click', () => {
    setMenu(!menu.classList.contains('is-open'));
  });
  menuClose?.addEventListener('click', () => setMenu(false));
  menu?.addEventListener('click', (event) => {
    if (event.target === menu) setMenu(false);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenu(false);
  });

  /* ------------------------------------------------------------ navigation */

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-goto]');
    if (!trigger) return;
    event.preventDefault();
    journey.jump(Number(trigger.dataset.goto));
    setMenu(false);
  });

  /* ------------------------------------------------------------------ intro */

  const introStarted = performance.now();
  let revealed = false;
  function reveal() {
    if (revealed) return;
    revealed = true;
    document.body.classList.add('is-ready');
    window.setTimeout(() => {
      if (intro) intro.style.display = 'none';
    }, 1400);
  }

  /* ----------------------------------------------------------------- update */

  let lastIndex = -1;

  function update(state) {
    const { rawIndex, rawLocal, progress } = state;

    // Overlay envelopes ---------------------------------------------------
    overlays.forEach((el, i) => {
      let opacity = 0;
      if (i === rawIndex) {
        const fadeIn = i === 0 ? 1 : smooth01(rawLocal / 0.055);
        const fadeOut =
          i === overlays.length - 1 ? 1 : 1 - smooth01((rawLocal - 0.94) / 0.06);
        opacity = Math.max(0, Math.min(fadeIn, fadeOut));
      }
      el.style.opacity = opacity.toFixed(3);
      el.style.visibility = opacity > 0.004 ? 'visible' : 'hidden';
      const active = opacity > 0.02;
      if (el.classList.contains('is-active') !== active) {
        el.classList.toggle('is-active', active);
      }
      const locked = opacity < 0.35;
      if (el.inert !== locked) el.inert = locked;
    });

    // Theme, rail, locator ------------------------------------------------
    // The photograph crossfade begins before the chapter changes. Let the
    // fixed type follow the incoming image a touch early so it never sits
    // ivory-on-ivory or ink-on-ink during the dissolve.
    const next = CHAPTERS[rawIndex + 1];
    const theme = next && rawLocal > 0.96 ? next.theme : CHAPTERS[rawIndex].theme;
    if (root.dataset.theme !== theme) root.dataset.theme = theme;

    if (rawIndex !== lastIndex) {
      lastIndex = rawIndex;
      railLinks.forEach((link, i) => link.classList.toggle('is-active', i === rawIndex));
      if (locatorIndex) locatorIndex.textContent = CHAPTERS[rawIndex].num;
      if (locatorName) locatorName.textContent = CHAPTERS[rawIndex].location;
      document.body.dataset.room = CHAPTERS[rawIndex].id;
    }

    if (progressBar) progressBar.style.width = `${(progress * 100).toFixed(2)}%`;

    // Labels --------------------------------------------------------------
    const activeOverlay = overlays[rawIndex];
    const overlayOpacity = activeOverlay ? Number(activeOverlay.style.opacity) : 0;

    hotspots.forEach((h) => {
      if (h.chapter !== rawIndex || overlayOpacity < 0.25 || window.innerWidth < 900) {
        h.el.classList.remove('is-visible');
        return;
      }
      const point = stage.project(h.u, h.v);
      if (!point) {
        h.el.classList.remove('is-visible');
        return;
      }

      const visible =
        point.x > 36 &&
        point.x < window.innerWidth - 36 &&
        point.y > 80 &&
        point.y < window.innerHeight - 80;

      if (!visible) {
        h.el.classList.remove('is-visible');
        return;
      }

      const flipped = h.flip || point.x > window.innerWidth * 0.68;
      h.el.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0) translate(${flipped ? 'calc(-100% + 6px)' : '-6px'}, -50%)`;
      h.el.classList.toggle('is-flipped', flipped);
      h.el.classList.add('is-visible');
    });

    // Loader --------------------------------------------------------------
    if (!revealed && performance.now() - introStarted > 950) reveal();
  }

  window.setTimeout(reveal, 4200);

  return { update, reveal };
}
