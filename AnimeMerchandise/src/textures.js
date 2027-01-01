// Procedural canvas artwork — every printed surface in the world (manga covers,
// posters, apparel prints, badges, the drop seal) is drawn here, so the whole
// collection shares one graphic language: halftone, seigaiha waves, vertical kanji.
import * as THREE from 'three';

export const PAL = {
  ink: '#0a0816',
  night: '#141033',
  indigo: '#2a1f6e',
  verm: '#ff3d2e',
  amber: '#ffb648',
  sakura: '#ff8fbf',
  tide: '#43e0dc',
  paper: '#f3ead9',
  gold: '#e8b75a',
};

const DISPLAY = '800 {s}px Syne, "Arial Black", sans-serif';
const KANJI = '800 {s}px "Shippori Mincho B1", "Yu Mincho", serif';
const MONO = '700 {s}px "Space Mono", monospace';
const f = (tpl, s) => tpl.replace('{s}', s);

function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

export function toTex(c, { repeat } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function seigaiha(g, x0, y0, w, h, r, color, alpha = 0.2, lw = 3) {
  g.save();
  g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  g.strokeStyle = color; g.globalAlpha = alpha; g.lineWidth = lw;
  let row = 0;
  for (let y = y0 + h + r; y > y0 - r; y -= r * 0.5, row++) {
    const off = row % 2 ? r : 0;
    for (let x = x0 - r * 2 + off; x < x0 + w + r * 2; x += r * 2) {
      for (let k = 1; k <= 3; k++) {
        g.beginPath(); g.arc(x, y, (r * k) / 3, Math.PI, 0); g.stroke();
      }
    }
  }
  g.restore();
}

function halftone(g, x0, y0, w, h, step, color, dir = 'y') {
  g.save();
  g.fillStyle = color;
  for (let y = y0; y < y0 + h; y += step) {
    for (let x = x0; x < x0 + w; x += step) {
      const t = dir === 'y' ? (y - y0) / h : (x - x0) / w;
      const r = step * 0.48 * t;
      if (r < 0.4) continue;
      g.beginPath(); g.arc(x + ((y / step) % 2 ? step / 2 : 0), y, r, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
}

function speedLines(g, cx, cy, n, r0, r1, color, alpha) {
  g.save(); g.strokeStyle = color; g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.sin(i * 12.9) * 0.05;
    g.lineWidth = 1 + (Math.sin(i * 7.3) * 0.5 + 0.5) * 3;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    g.stroke();
  }
  g.restore();
}

function vText(g, text, x, y, size, font, color, gap = 1.02, stroke = 0) {
  g.save();
  g.font = f(font, size); g.textAlign = 'center'; g.textBaseline = 'top';
  [...text].forEach((ch, i) => {
    if (stroke) { g.strokeStyle = color; g.lineWidth = stroke; g.strokeText(ch, x, y + i * size * gap); }
    else { g.fillStyle = color; g.fillText(ch, x, y + i * size * gap); }
  });
  g.restore();
}

// ---------------------------------------------------------------- manga
export const MANGA = [
  { vol: '01', kanji: '星守', bg: '#14103a', fg: PAL.paper, acc: PAL.verm },
  { vol: '02', kanji: '狐火', bg: PAL.verm, fg: PAL.ink, acc: PAL.amber },
  { vol: '03', kanji: '潮騒', bg: '#062a3c', fg: '#e8fbff', acc: PAL.tide },
  { vol: '04', kanji: '桜雨', bg: '#ffd9e8', fg: '#3a1030', acc: PAL.sakura },
  { vol: '05', kanji: '月影', bg: PAL.paper, fg: PAL.ink, acc: PAL.indigo },
  { vol: '06', kanji: '夜行', bg: '#1d1a24', fg: PAL.amber, acc: PAL.verm },
  { vol: '07', kanji: '夜明', bg: PAL.amber, fg: PAL.ink, acc: '#ffffff' },
];

export function mangaCover(m) {
  const [c, g] = cv(512, 768);
  g.fillStyle = m.bg; g.fillRect(0, 0, 512, 768);
  seigaiha(g, 0, 420, 512, 348, 46, m.acc, 0.28, 3);
  speedLines(g, 200, 330, 90, 150, 520, m.fg, 0.12);
  // sun / moon disc
  g.fillStyle = m.acc; g.beginPath(); g.arc(200, 330, 150, 0, Math.PI * 2); g.fill();
  halftone(g, 50, 180, 300, 300, 14, m.bg, 'y');
  g.globalCompositeOperation = 'destination-over';
  g.globalCompositeOperation = 'source-over';
  // vertical kanji
  vText(g, m.kanji, 420, 70, 150, KANJI, m.fg, 1.0);
  // series title
  g.fillStyle = m.fg; g.font = f(DISPLAY, 46); g.textAlign = 'left';
  g.fillText('YOAKE', 34, 74);
  g.font = f(MONO, 15); g.globalAlpha = 0.8;
  g.fillText('LAST TRAIN TO DAWN', 36, 102);
  g.globalAlpha = 1;
  // volume number (outlined)
  g.font = f(DISPLAY, 210); g.lineWidth = 5; g.strokeStyle = m.fg;
  g.strokeText(m.vol, 24, 700);
  // bottom band
  g.fillStyle = m.fg; g.fillRect(0, 718, 512, 50);
  g.fillStyle = m.bg; g.font = f(MONO, 16);
  g.fillText('HOSHIMORI COMICS  ·  VOL.' + m.vol, 24, 750);
  for (let i = 0; i < 22; i++) g.fillRect(380 + i * 5, 728, (i % 3) + 1, 30);
  return toTex(c);
}

export function mangaSpine(m) {
  const [c, g] = cv(96, 768);
  g.fillStyle = m.bg; g.fillRect(0, 0, 96, 768);
  g.fillStyle = m.acc; g.fillRect(0, 0, 96, 80);
  g.fillStyle = m.bg; g.font = f(DISPLAY, 38); g.textAlign = 'center';
  g.fillText(m.vol, 48, 56);
  vText(g, m.kanji + '・星守', 48, 120, 54, KANJI, m.fg, 1.05);
  g.fillStyle = m.fg; g.fillRect(16, 700, 64, 3);
  return toTex(c);
}

export function mangaBack(m) {
  const [c, g] = cv(256, 384);
  g.fillStyle = m.bg; g.fillRect(0, 0, 256, 384);
  g.fillStyle = m.fg; g.globalAlpha = 0.55;
  for (let i = 0; i < 9; i++) g.fillRect(28, 60 + i * 18, 150 + Math.sin(i * 3) * 40, 5);
  g.globalAlpha = 1;
  g.fillStyle = m.acc; g.fillRect(28, 300, 70, 40);
  return toTex(c);
}

// ---------------------------------------------------------------- posters
export function poster(kind) {
  const [c, g] = cv(640, 900);
  if (kind === 'moon') {
    const gr = g.createLinearGradient(0, 0, 0, 900);
    gr.addColorStop(0, '#0b0930'); gr.addColorStop(0.62, '#3a1d6e'); gr.addColorStop(1, PAL.verm);
    g.fillStyle = gr; g.fillRect(0, 0, 640, 900);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`;
      g.fillRect(Math.random() * 640, Math.random() * 500, 2, 2);
    }
    g.fillStyle = PAL.paper; g.beginPath(); g.arc(320, 360, 200, 0, Math.PI * 2); g.fill();
    halftone(g, 120, 160, 400, 400, 16, '#c9b8d8', 'x');
    g.fillStyle = '#071a2c'; g.fillRect(0, 600, 640, 300);
    seigaiha(g, 0, 600, 640, 300, 52, PAL.tide, 0.7, 3);
    vText(g, '夜明け', 80, 120, 70, KANJI, PAL.paper, 1.05);
    g.fillStyle = PAL.paper; g.font = f(DISPLAY, 40); g.textAlign = 'right';
    g.fillText('MOON TIDE', 600, 860);
  } else if (kind === 'fox') {
    g.fillStyle = PAL.verm; g.fillRect(0, 0, 640, 900);
    speedLines(g, 320, 420, 140, 120, 700, PAL.ink, 0.22);
    // geometric fox mask
    g.fillStyle = PAL.paper;
    g.beginPath();
    g.moveTo(170, 180); g.lineTo(250, 330); g.lineTo(390, 330); g.lineTo(470, 180);
    g.lineTo(480, 420); g.lineTo(320, 640); g.lineTo(160, 420); g.closePath(); g.fill();
    g.fillStyle = PAL.verm;
    g.beginPath(); g.moveTo(195, 230); g.lineTo(240, 330); g.lineTo(205, 360); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(445, 230); g.lineTo(400, 330); g.lineTo(435, 360); g.closePath(); g.fill();
    g.fillStyle = PAL.ink;
    g.beginPath(); g.ellipse(255, 430, 52, 12, 0.35, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(385, 430, 52, 12, -0.35, 0, Math.PI * 2); g.fill();
    g.strokeStyle = PAL.verm; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(320, 350); g.quadraticCurveTo(300, 400, 320, 470); g.stroke();
    g.beginPath(); g.moveTo(230, 520); g.quadraticCurveTo(280, 540, 300, 590); g.stroke();
    g.beginPath(); g.moveTo(410, 520); g.quadraticCurveTo(360, 540, 340, 590); g.stroke();
    g.fillStyle = PAL.ink; g.beginPath(); g.arc(320, 620, 14, 0, Math.PI * 2); g.fill();
    vText(g, '狐火', 580, 60, 80, KANJI, PAL.ink);
    g.fillStyle = PAL.ink; g.font = f(DISPLAY, 46); g.textAlign = 'left';
    g.fillText('FOX-FIRE', 40, 840);
    g.font = f(MONO, 18); g.fillText('EMBER SHRINE · PRINT 02/07', 42, 872);
  } else {
    g.fillStyle = '#ffd5e6'; g.fillRect(0, 0, 640, 900);
    halftone(g, 0, 0, 640, 900, 18, '#ff9cc6', 'y');
    g.strokeStyle = '#3a1030'; g.lineCap = 'round';
    const br = (x, y, a, len, w, d) => {
      if (d > 5) return;
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      br(x2, y2, a - 0.45, len * 0.72, w * 0.68, d + 1);
      br(x2, y2, a + 0.38, len * 0.7, w * 0.66, d + 1);
    };
    br(80, 900, -1.1, 230, 26, 0);
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * 640, y = Math.random() * 700, r = 10 + Math.random() * 14;
      g.fillStyle = i % 4 ? '#ff6fa8' : '#ffffff';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, r * 0.32, a, 0, Math.PI * 2); g.fill();
      }
    }
    vText(g, '桜', 520, 80, 190, KANJI, '#3a1030');
    g.fillStyle = '#3a1030'; g.font = f(DISPLAY, 60); g.textAlign = 'left';
    g.fillText('STATIC', 40, 850);
  }
  return toTex(c);
}

// ---------------------------------------------------------------- apparel print
// Drawn over the whole silhouette bounds (u,v = shape x,y), so the print sits on the chest.
export function apparelPrint({ base, ink, accent, hood = true, kanji = '星守', w = 3.44, h = 2.81, chestY = 0.62 }) {
  const W = 1024, H = Math.round((W * h) / w);
  const [c, g] = cv(W, H);
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  // fabric weave
  g.globalAlpha = 0.06; g.fillStyle = ink;
  for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
  g.globalAlpha = 1;
  const cx = W / 2, cy = H * (1 - chestY);
  if (hood) {
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.beginPath(); g.ellipse(cx, H * 0.1, 105, 70, 0, 0, Math.PI * 2); g.fill();
    // drawstring eyelets
    g.fillStyle = accent; g.beginPath(); g.arc(cx - 70, H * 0.21, 9, 0, 7); g.arc(cx + 70, H * 0.21, 9, 0, 7); g.fill();
    // kangaroo pocket
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(cx - 200, H * 0.92); g.lineTo(cx - 160, H * 0.72); g.lineTo(cx + 160, H * 0.72); g.lineTo(cx + 200, H * 0.92); g.stroke();
  } else {
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 10;
    g.beginPath(); g.ellipse(cx, H * 0.05, 120, 60, 0, 0, Math.PI); g.stroke();
  }
  // hem ribbing
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, H - 34, W, 34);
  // chest print: disc + vertical kanji + type ring
  g.fillStyle = accent; g.beginPath(); g.arc(cx, cy, 120, 0, Math.PI * 2); g.fill();
  halftone(g, cx - 120, cy - 120, 240, 240, 11, base, 'y');
  vText(g, kanji, cx, cy - 115, 112, KANJI, ink, 0.98);
  g.save(); g.translate(cx, cy); g.fillStyle = ink; g.font = f(MONO, 20);
  const ring = 'LAST TRAIN TO DAWN · DROP 07 · HOSHIMORI · ';
  [...ring].forEach((ch, i) => {
    g.save(); g.rotate((i / ring.length) * Math.PI * 2); g.fillText(ch, -6, -150); g.restore();
  });
  g.restore();
  const t = toTex(c);
  t.repeat.set(1 / w, 1 / h);
  t.offset.set(0.5, 0);
  return t;
}

// ---------------------------------------------------------------- badges / seal
export function badge(kanji, bg, fg, ring) {
  const [c, g] = cv(256, 256);
  g.fillStyle = bg; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
  g.strokeStyle = ring; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
  seigaiha(g, 0, 150, 256, 106, 24, ring, 0.35, 2);
  g.fillStyle = fg; g.font = f(KANJI, 120); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(kanji, 128, 122);
  return toTex(c);
}

export function seal() {
  const [c, g] = cv(1024, 1024);
  const gr = g.createRadialGradient(420, 380, 50, 512, 512, 512);
  gr.addColorStop(0, '#ffe7a8'); gr.addColorStop(0.6, PAL.gold); gr.addColorStop(1, '#8a5a1c');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = '#6b4312'; g.lineWidth = 6;
  g.beginPath(); g.arc(512, 512, 470, 0, 7); g.stroke();
  g.beginPath(); g.arc(512, 512, 400, 0, 7); g.stroke();
  g.save(); g.translate(512, 512); g.fillStyle = '#5a3810'; g.font = f(MONO, 38);
  const ring = 'HOSHIMORI · DROP 07 · 777 NUMBERED PIECES · 12.07.2026 · ';
  [...ring].forEach((ch, i) => { g.save(); g.rotate((i / ring.length) * Math.PI * 2); g.fillText(ch, -11, -418); g.restore(); });
  g.restore();
  // red hanko square
  g.fillStyle = '#c8231b'; g.fillRect(272, 272, 480, 480);
  g.strokeStyle = '#ffe7c8'; g.lineWidth = 14; g.strokeRect(300, 300, 424, 424);
  g.fillStyle = '#ffe7c8'; g.font = f(KANJI, 200); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('限', 410, 410); g.fillText('定', 614, 410);
  g.fillText('七', 410, 614); g.fillText('號', 614, 614);
  return toTex(c);
}

// ---------------------------------------------------------------- atmosphere
export function glow(inner = 'rgba(255,255,255,1)') {
  const [c, g] = cv(256, 256);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, inner); gr.addColorStop(0.25, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return toTex(c);
}

export function moon() {
  const [c, g] = cv(1024, 1024);
  const gr = g.createRadialGradient(440, 420, 40, 512, 512, 500);
  gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.75, '#f3e3d0'); gr.addColorStop(1, '#e2c7c0');
  g.fillStyle = gr; g.beginPath(); g.arc(512, 512, 500, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(512, 512, 500, 0, 7); g.clip();
  for (let i = 0; i < 26; i++) {
    const x = 150 + Math.random() * 720, y = 150 + Math.random() * 720, r = 20 + Math.random() * 90;
    g.fillStyle = 'rgba(190,160,175,0.22)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  halftone(g, 0, 0, 1024, 1024, 22, 'rgba(160,130,170,0.35)', 'x');
  g.restore();
  return toTex(c);
}

export function cloud() {
  const [c, g] = cv(512, 256);
  for (let i = 0; i < 30; i++) {
    const x = 90 + Math.random() * 330, y = 110 + Math.random() * 60, r = 40 + Math.random() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  return toTex(c);
}

export function kanjiBanner(text, color, sub) {
  const [c, g] = cv(512, 1200);
  vText(g, text, 256, 30, 400, KANJI, color, 1.02, 7);
  if (sub) {
    g.fillStyle = color; g.font = f(MONO, 22); g.textAlign = 'center';
    g.fillText(sub, 256, 1170);
  }
  return toTex(c);
}

export function plaque(text) {
  const [c, g] = cv(256, 64);
  g.fillStyle = '#c99a45'; g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#3b2608'; g.font = f(MONO, 22); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 33);
  return toTex(c);
}
