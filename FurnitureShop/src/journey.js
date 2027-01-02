import { CHAPTERS } from './data.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * Maps the document scroll to a chapter and a 0–1 position inside it.
 * The same state drives the photographs, the editorial overlays and the
 * projected labels, so all three stay in step.
 */
export class Journey {
  constructor() {
    this.chapters = CHAPTERS;
    this.sections = [...document.querySelectorAll('.chapter[data-chapter]')].sort(
      (a, b) => Number(a.dataset.chapter) - Number(b.dataset.chapter),
    );
    this.tops = [];
    this.maxScroll = 1;
    this.height = window.innerHeight;
    this.smoothY = window.scrollY || 0;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.state = null;

    this.measure();
  }

  measure() {
    const doc = document.documentElement;
    this.tops = this.sections.map((el) => {
      const rect = el.getBoundingClientRect();
      return rect.top + (window.scrollY || 0);
    });
    this.maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    this.height = window.innerHeight;
  }

  locate(scroll) {
    const total = this.sections.length;
    for (let i = 0; i < total; i += 1) {
      const start = this.tops[i];
      const next = this.tops[i + 1];
      const end =
        i === total - 1
          ? Math.max(start + 1, this.maxScroll + window.innerHeight * 0.02)
          : next;

      if (scroll < end || i === total - 1) {
        const local = clamp((scroll - start) / Math.max(1, end - start), 0, 1);
        return { index: i, local, chapter: this.chapters[i] };
      }
    }
    const last = total - 1;
    return { index: last, local: 1, chapter: this.chapters[last] };
  }

  jump(index) {
    const clamped = clamp(Number(index), 0, this.sections.length - 1);
    const start = this.tops[clamped];
    const end =
      clamped === this.sections.length - 1 ? this.maxScroll : this.tops[clamped + 1];
    const target = clamped === 0 ? 0 : start + Math.max(1, end - start) * 0.16;

    window.scrollTo({
      top: target,
      behavior: this.reduced ? 'auto' : 'smooth',
    });
  }

  update(dt) {
    const rawScroll = clamp(window.scrollY || 0, 0, this.maxScroll);
    const ease = this.reduced ? 1 : 1 - Math.exp(-dt * 6.5);
    this.smoothY += (rawScroll - this.smoothY) * ease;

    const raw = this.locate(rawScroll);
    const flown = this.locate(this.smoothY);

    this.state = {
      ...raw,
      rawIndex: raw.index,
      rawLocal: raw.local,
      index: flown.index,
      local: flown.local,
      progress: rawScroll / this.maxScroll,
      scroll: rawScroll,
    };

    return this.state;
  }
}
