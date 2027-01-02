import './styles.css';
import { createPhotoStage } from './photoStage.js';
import { Journey } from './journey.js';
import { createUI } from './ui.js';

const stage = createPhotoStage();
const journey = new Journey();
const ui = createUI({ stage, journey });

journey.measure();

let resizeTimer = null;
window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => journey.measure(), 140);
});

window.addEventListener('load', () => journey.measure());

if (document.fonts?.ready) {
  document.fonts.ready.then(() => journey.measure());
}

let last = performance.now();
let frames = 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;

  const state = journey.update(dt);
  stage.update(state, dt);
  ui.update(state);

  frames += 1;
  if (frames === 2) journey.measure();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
