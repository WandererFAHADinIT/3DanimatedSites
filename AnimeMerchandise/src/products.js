// Cel-shaded collectible objects. One rendering language for everything:
// 3-band toon shading + an inverted-hull ink outline, so figures, books and
// apparel all read as hand-finished vinyl collectibles from the same studio.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';

const INK = new THREE.Color(T.PAL.ink);

let _grad;
function gradientMap() {
  if (_grad) return _grad;
  const d = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
  _grad = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat);
  _grad.minFilter = _grad.magFilter = THREE.NearestFilter;
  _grad.needsUpdate = true;
  return _grad;
}

export function toon(color, extra = {}) {
  return new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: gradientMap(), ...extra });
}

const outlineCache = new WeakMap();
function outlineGeometry(geo) {
  if (outlineCache.has(geo)) return outlineCache.get(geo);
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', geo.getAttribute('position').clone());
  if (geo.index) g.setIndex(geo.index.clone());
  g = mergeVertices(g, 1e-3);
  g.computeVertexNormals();
  outlineCache.set(geo, g);
  return g;
}

const outlineMats = new Map();
function outlineMaterial(thick) {
  const k = thick.toFixed(3);
  if (outlineMats.has(k)) return outlineMats.get(k);
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: thick }, uC: { value: INK } }]),
    vertexShader: /* glsl */ `
      uniform float uT;
      #include <fog_pars_vertex>
      void main(){
        vec4 mvPosition = modelViewMatrix * vec4(position + normal * uT, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uC;
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor = vec4(uC, 1.0);
        #include <fog_fragment>
      }`,
    side: THREE.BackSide,
    fog: true,
  });
  outlineMats.set(k, m);
  return m;
}

/** Mesh + ink outline. opts: pos, rot, scale, outline (thickness, 0 = none) */
export function part(geo, mat, opts = {}) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? toon(mat) : mat);
  if (opts.pos) m.position.set(...opts.pos);
  if (opts.rot) m.rotation.set(...opts.rot);
  if (opts.scale) (Array.isArray(opts.scale) ? m.scale.set(...opts.scale) : m.scale.setScalar(opts.scale));
  const th = opts.outline ?? 0.025;
  if (th > 0) m.add(new THREE.Mesh(outlineGeometry(geo), outlineMaterial(th)));
  if (opts.parent) opts.parent.add(m);
  return m;
}

// ======================================================================= FIGURE
export const COLORWAYS = {
  ember: { robe: '#f6f0e6', hakama: '#2a1f5e', trim: '#ff3d2e', hair: '#f4f1ff', eye: '#ff4a2a', scarf: '#ff3d2e', tip: '#ffb648', inner: '#ff9b9b' },
  tide: { robe: '#1f2d63', hakama: '#0d1430', trim: '#43e0dc', hair: '#c9f6ff', eye: '#2fd8e8', scarf: '#43e0dc', tip: '#ffffff', inner: '#7fd9ff' },
  sakura: { robe: '#fff1f6', hakama: '#5c2a4d', trim: '#ff6fa8', hair: '#ffd2e6', eye: '#ff3f8f', scarf: '#ff8fbf', tip: '#ffffff', inner: '#ff9cc6' },
};

function lathe(pts, seg = 40) {
  return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
}

export function buildFigure(colorway = 'ember') {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const roles = {};
  const reg = (role, mesh) => { (roles[role] ||= []).push(mesh.material); return mesh; };
  const cw = COLORWAYS[colorway];
  const skin = '#ffe4d6';

  // --- display base
  part(new THREE.CylinderGeometry(1.15, 1.28, 0.32, 56), '#17132f', { pos: [0, 0.16, 0], parent: root, outline: 0.02 });
  part(new THREE.TorusGeometry(1.17, 0.035, 8, 64), toon(T.PAL.gold), { pos: [0, 0.32, 0], rot: [Math.PI / 2, 0, 0], parent: root, outline: 0 });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.2), new THREE.MeshBasicMaterial({ map: T.plaque('KITSUNE RONIN · 041/300') }));
  pl.position.set(0, 0.17, 1.235); pl.rotation.x = -0.2; root.add(pl);
  root.userData.base = pl;

  // --- lower body
  part(new THREE.SphereGeometry(0.14, 16, 12), '#1a1030', { pos: [-0.22, 0.4, 0.25], scale: [1, 0.7, 1.4], parent: body });
  part(new THREE.SphereGeometry(0.14, 16, 12), '#1a1030', { pos: [0.22, 0.4, 0.25], scale: [1, 0.7, 1.4], parent: body });
  reg('hakama', part(lathe([[0.02, 0], [0.64, 0], [0.6, 0.14], [0.47, 0.68], [0.38, 1.05], [0.02, 1.08]]), cw.hakama, { pos: [0, 0.36, 0], parent: body }));
  // pleats
  for (let i = -2; i <= 2; i++) {
    part(new THREE.BoxGeometry(0.02, 0.9, 0.02), toon('#000000', { transparent: true, opacity: 0.25 }), { pos: [i * 0.16, 0.85, 0.55 - Math.abs(i) * 0.06], rot: [-0.13, 0, i * -0.06], parent: body, outline: 0 });
  }

  // --- torso / haori
  reg('robe', part(lathe([[0.02, 0], [0.42, 0], [0.46, 0.22], [0.42, 0.56], [0.3, 0.76], [0.12, 0.86], [0.02, 0.87]]), cw.robe, { pos: [0, 1.32, 0], parent: body }));
  reg('trim', part(new THREE.CylinderGeometry(0.455, 0.47, 0.18, 40), cw.trim, { pos: [0, 1.44, 0], parent: body }));
  // obi knot
  reg('trim', part(new THREE.SphereGeometry(0.12, 16, 12), cw.trim, { pos: [0, 1.44, -0.47], scale: [1.6, 1, 0.8], parent: body }));
  // lapel V
  reg('trim', part(new THREE.BoxGeometry(0.07, 0.58, 0.04), cw.trim, { pos: [-0.12, 1.86, 0.36], rot: [-0.45, 0, -0.42], parent: body, outline: 0.012 }));
  reg('trim', part(new THREE.BoxGeometry(0.07, 0.58, 0.04), cw.trim, { pos: [0.12, 1.86, 0.36], rot: [-0.45, 0, 0.42], parent: body, outline: 0.012 }));

  // sleeves — wide haori bells
  const sleeveGeo = lathe([[0.02, 0], [0.16, 0], [0.24, 0.3], [0.33, 0.62], [0.34, 0.72], [0.02, 0.73]], 28);
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(0.4 * s, 2.0, 0);
    arm.rotation.z = s * 2.55;
    arm.rotation.x = -0.25;
    body.add(arm);
    reg('robe', part(sleeveGeo, cw.robe, { parent: arm }));
    reg('trim', part(new THREE.TorusGeometry(0.335, 0.04, 8, 32), cw.trim, { pos: [0, 0.7, 0], rot: [Math.PI / 2, 0, 0], parent: arm, outline: 0 }));
    part(new THREE.SphereGeometry(0.12, 16, 12), skin, { pos: [0, 0.68, 0.05], parent: arm });
  }

  // --- katana on the back
  const kat = new THREE.Group();
  kat.position.set(0, 1.85, -0.5); kat.rotation.set(0.15, 0, 0.95); body.add(kat);
  part(new THREE.CylinderGeometry(0.05, 0.045, 2.1, 12), '#141022', { parent: kat });
  reg('trim', part(new THREE.CylinderGeometry(0.055, 0.055, 0.5, 12), cw.trim, { pos: [0, 1.35, 0], parent: kat }));
  part(new THREE.TorusGeometry(0.1, 0.03, 8, 24), toon(T.PAL.gold), { pos: [0, 1.08, 0], rot: [Math.PI / 2, 0, 0], parent: kat, outline: 0.01 });

  // --- tails (three, fanned)
  const tailGeo = lathe(Array.from({ length: 14 }, (_, i) => {
    const t = i / 13;
    return [Math.max(0.01, Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.7) * 0.3 * (0.7 + t * 0.6)), t * 1.5];
  }), 24);
  const tipGeo = lathe(Array.from({ length: 8 }, (_, i) => {
    const t = i / 7;
    return [Math.max(0.01, Math.sin(Math.PI * (0.5 + t * 0.5)) * 0.31), t * 0.42];
  }), 24);
  [-0.55, 0, 0.55].forEach((z, i) => {
    const tg = new THREE.Group();
    tg.position.set(0, 1.15, -0.42);
    tg.rotation.set(-1.05 + Math.abs(z) * 0.25, 0, z);
    body.add(tg);
    reg('hair', part(tailGeo, cw.hair, { parent: tg }));
    reg('tip', part(tipGeo, cw.tip, { pos: [0, 1.36, 0], parent: tg, outline: 0.015 }));
    tg.userData.phase = i * 1.3;
    (root.userData.tails ||= []).push(tg);
  });

  // --- scarf: a flowing tube (animated each frame)
  const scarfPts = [[-0.32, 2.12, 0.18], [0, 2.18, 0.34], [0.32, 2.12, 0.16], [0.5, 2.06, -0.24], [0.9, 2.1, -0.66], [1.4, 2.34, -0.92], [1.95, 2.2, -1.25], [2.4, 2.42, -1.45]]
    .map(p => new THREE.Vector3(...p));
  const scarfGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(scarfPts), 80, 0.085, 8, false);
  scarfGeo.userData.base = scarfGeo.attributes.position.array.slice();
  const scarfMesh = reg('scarf', part(scarfGeo, cw.scarf, { parent: body, outline: 0 }));
  scarfMesh.add(new THREE.Mesh(scarfGeo, outlineMaterial(0.015))); // shares the animated geometry
  root.userData.scarf = scarfGeo;

  // --- head
  const head = new THREE.Group();
  head.position.set(0, 2.75, 0.02); body.add(head);
  root.userData.head = head;
  part(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 16), skin, { pos: [0, -0.62, 0], parent: head, outline: 0.012 });
  part(new THREE.SphereGeometry(0.62, 48, 32), skin, { scale: [1, 0.94, 0.97], parent: head });
  // hair: crown cap + back shell + bangs + side locks + spikes
  reg('hair', part(new THREE.SphereGeometry(0.67, 48, 24, 0, Math.PI * 2, 0, 1.22), cw.hair, { pos: [0, 0.02, -0.02], parent: head }));
  reg('hair', part(new THREE.SphereGeometry(0.665, 40, 24, Math.PI / 2 + 1.0, Math.PI * 2 - 2.0, 0, 2.35), cw.hair, { pos: [0, 0, -0.02], parent: head }));
  const bang = new THREE.ConeGeometry(0.13, 0.5, 12);
  [[-0.42, -0.5], [-0.22, -0.18], [0, -0.04], [0.22, 0.2], [0.42, 0.5]].forEach(([x, rz]) => {
    reg('hair', part(bang, cw.hair, { pos: [x, 0.16 - Math.abs(x) * 0.12, 0.54 - Math.abs(x) * 0.3], rot: [Math.PI + 0.45, 0, rz], parent: head, outline: 0.015 }));
  });
  const lock = new THREE.ConeGeometry(0.14, 0.95, 12);
  for (const s of [-1, 1]) reg('hair', part(lock, cw.hair, { pos: [0.56 * s, -0.25, 0.14], rot: [Math.PI, 0, s * 0.12], parent: head, outline: 0.015 }));
  const spike = new THREE.ConeGeometry(0.16, 0.6, 10);
  [[-0.4, -0.6], [-0.1, -0.85], [0.25, -0.75], [0.5, -0.45]].forEach(([x, rx], i) => {
    reg('hair', part(spike, cw.hair, { pos: [x, 0.05 + (i % 2) * 0.12, -0.55], rot: [rx - 0.6, 0, x * 0.8], parent: head, outline: 0.015 }));
  });
  // fox ears
  const ear = new THREE.ConeGeometry(0.2, 0.52, 4);
  const earIn = new THREE.ConeGeometry(0.11, 0.34, 4);
  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(0.36 * s, 0.6, -0.04); eg.rotation.set(-0.08, s * 0.2, -s * 0.38); head.add(eg);
    reg('hair', part(ear, cw.hair, { pos: [0, 0.2, 0], rot: [0, Math.PI / 4, 0], parent: eg }));
    reg('inner', part(earIn, toon(cw.inner), { pos: [0, 0.16, 0.07], rot: [0.1, Math.PI / 4, 0], parent: eg, outline: 0 }));
  }
  // eyes — big anime eyes with glowing iris + double highlight
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(0.22 * s, -0.06, 0.54); eye.rotation.y = s * 0.38; head.add(eye);
    eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: '#160c2c' })));
    eye.children[0].scale.set(0.82, 1.3, 0.35);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(cw.eye) }));
    iris.scale.set(0.8, 1.05, 0.3); iris.position.set(0, -0.03, 0.03); eye.add(iris);
    roles.eye = roles.eye || []; roles.eye.push(iris.material);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    hl.position.set(0.035 * s, 0.06, 0.05); eye.add(hl);
    const hl2 = hl.clone(); hl2.scale.setScalar(0.5); hl2.position.set(-0.03 * s, -0.06, 0.05); eye.add(hl2);
    // brow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: '#2b1a3a' }));
    brow.position.set(0, 0.2, 0.03); brow.rotation.z = s * -0.18; eye.add(brow);
    // blush
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), new THREE.MeshBasicMaterial({ color: '#ff8aa0', transparent: true, opacity: 0.45 }));
    blush.position.set(0.04 * s, -0.2, 0.03); blush.scale.y = 0.5; eye.add(blush);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 16, Math.PI), new THREE.MeshBasicMaterial({ color: '#5a2030' }));
  mouth.position.set(0, -0.3, 0.6); mouth.rotation.z = Math.PI; head.add(mouth);
  // fox mask worn on the side of the head
  const mask = new THREE.Group();
  mask.position.set(0.5, 0.3, 0.28); mask.rotation.set(0, 0.9, -0.35); head.add(mask);
  part(new THREE.SphereGeometry(0.24, 24, 16), '#ffffff', { scale: [1, 1.15, 0.45], parent: mask, outline: 0.015 });
  for (const s of [-1, 1]) {
    reg('trim', part(new THREE.ConeGeometry(0.09, 0.22, 4), cw.trim, { pos: [0.13 * s, 0.26, 0], rot: [0, 0, -s * 0.4], parent: mask, outline: 0.01 }));
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: '#160c2c' }));
    slit.position.set(0.08 * s, 0.04, 0.11); slit.rotation.z = s * 0.35; mask.add(slit);
  }

  function setColorway(name) {
    const c = COLORWAYS[name];
    for (const role in roles) {
      if (!c[role]) continue;
      for (const m of roles[role]) m.color.set(c[role]);
    }
  }

  function animate(t) {
    body.position.y = Math.sin(t * 1.3) * 0.03;
    head.rotation.z = Math.sin(t * 0.9) * 0.04;
    head.rotation.y = Math.sin(t * 0.6) * 0.08;
    for (const tg of root.userData.tails) tg.rotation.y = Math.sin(t * 1.4 + tg.userData.phase) * 0.18;
    const g = root.userData.scarf, a = g.attributes.position.array, b = g.userData.base;
    for (let i = 0; i < a.length; i += 3) {
      const w = Math.max(0, b[i] - 0.3);
      a[i + 1] = b[i + 1] + Math.sin(t * 2.4 - b[i] * 2.2) * 0.09 * w;
      a[i + 2] = b[i + 2] + Math.cos(t * 1.9 - b[i] * 1.7) * 0.06 * w;
    }
    g.attributes.position.needsUpdate = true;
  }

  root.userData.setColorway = setColorway;
  root.userData.animate = animate;
  return root;
}

// ======================================================================= MANGA
const mangaTex = new Map();
function mangaMats(i) {
  if (mangaTex.has(i)) return mangaTex.get(i);
  const m = T.MANGA[i % T.MANGA.length];
  const pages = toon('#efe6d2');
  const mats = [pages, toon('#ffffff', { map: T.mangaSpine(m) }), pages, pages, toon('#ffffff', { map: T.mangaCover(m) }), toon('#ffffff', { map: T.mangaBack(m) })];
  mangaTex.set(i, mats);
  return mats;
}
const mangaGeo = new THREE.BoxGeometry(0.72, 1.06, 0.16);

export function mangaVolume(i, outline = 0.012) {
  return part(mangaGeo, mangaMats(i), { outline });
}

export function mangaStack() {
  const g = new THREE.Group();
  // collector slipcase
  const caseMat = toon('#17132f');
  part(new THREE.BoxGeometry(1.4, 1.16, 0.84), caseMat, { pos: [0, 0.58, 0], parent: g, outline: 0.02 });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.95), new THREE.MeshBasicMaterial({ map: T.mangaCover(T.MANGA[6]), toneMapped: false }));
  label.position.set(0, 0.58, 0.425); g.add(label);
  // volumes leaning out of the case top + one fanned in front
  [0, 2, 4].forEach((k, i) => {
    const v = mangaVolume(k);
    v.position.set(-0.42 + i * 0.42, 1.0 + i * 0.06, -0.1);
    v.rotation.set(0, Math.PI / 2 - 0.2, (i - 1) * 0.12);
    g.add(v);
  });
  const front = mangaVolume(1, 0.015);
  front.position.set(0.95, 0.55, 0.45); front.rotation.set(0, -0.35, -0.22);
  g.add(front);
  return g;
}

// ======================================================================= APPAREL
function silhouette(right) {
  const s = new THREE.Shape();
  const pts = [...right, ...right.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  s.moveTo(-right[0][0], right[0][1]);
  pts.forEach(([x, y]) => s.lineTo(x, y));
  return s;
}
const HOODIE = [[0.26, 1.63], [0.52, 1.4], [0.52, 1.06], [0.84, 0.9], [1.3, 0.6], [1.72, -0.42], [1.42, -0.62], [0.9, 0.16], [0.82, -0.94], [0.76, -1.15], [0, -1.18]];
const TEE = [[0.32, 1.02], [0.82, 0.92], [1.42, 0.5], [1.18, 0.08], [0.82, 0.32], [0.8, -1.0], [0.78, -1.15], [0, -1.18]];

function apparel(right, print, sideColor) {
  const geo = new THREE.ExtrudeGeometry(silhouette(right), { depth: 0.22, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 3, curveSegments: 4 });
  geo.translate(0, 0, -0.11);
  return part(geo, [toon('#ffffff', { map: print }), toon(sideColor)], { outline: 0.02 });
}

export function hoodie(base = '#15112e', ink = T.PAL.paper, accent = T.PAL.verm) {
  const g = new THREE.Group();
  const tex = T.apparelPrint({ base, ink, accent, hood: true, w: 3.44, h: 2.81 });
  tex.offset.set(0.5, 1.18 / 2.81);
  g.add(apparel(HOODIE, tex, base));
  // drawstrings
  for (const s of [-1, 1]) part(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 8), toon(accent), { pos: [0.2 * s, 0.98, 0.2], rot: [0.1, 0, s * 0.05], parent: g, outline: 0.008 });
  // hanger
  const hk = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 24, Math.PI * 1.4), toon(T.PAL.gold));
  hk.position.set(0, 1.85, 0); hk.rotation.z = -0.2; g.add(hk);
  return g;
}

export function tee(base = '#f3ead9', ink = '#3a1030', accent = T.PAL.sakura) {
  const tex = T.apparelPrint({ base, ink, accent, hood: false, kanji: '桜', w: 2.84, h: 2.2, chestY: 0.6 });
  tex.repeat.set(1 / 2.84, 1 / 2.2); tex.offset.set(0.5, 1.18 / 2.2);
  const g = new THREE.Group();
  g.add(apparel(TEE, tex, base));
  return g;
}

// ======================================================================= PRINTS / ACCESSORIES
export function framedPrint(kind, w = 1.5, h = 2.1, frame = '#0f0b1f') {
  const g = new THREE.Group();
  part(new THREE.BoxGeometry(w, h, 0.08), frame, { parent: g, outline: 0.015 });
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.88, h * 0.9), new THREE.MeshBasicMaterial({ map: T.poster(kind) }));
  art.position.z = 0.045; g.add(art);
  return g;
}

export function starCharm() {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.26 : 0.62, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  geo.center();
  part(geo, toon(T.PAL.amber, { transparent: true, opacity: 0.92, emissive: new THREE.Color('#5a2a00') }), { parent: g, outline: 0.02 });
  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ map: T.badge('星', T.PAL.ink, T.PAL.amber, T.PAL.amber) }));
  inner.position.z = 0.1; g.add(inner);
  for (let i = 0; i < 4; i++) {
    const l = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 16), toon(T.PAL.gold));
    l.position.set(0, 0.7 + i * 0.12, 0); l.rotation.y = i % 2 ? Math.PI / 2 : 0; g.add(l);
  }
  return g;
}

export function pinSet() {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.4, 0.4, 0.08, 48);
  const gold = toon(T.PAL.gold);
  [['狐', T.PAL.verm, T.PAL.paper, T.PAL.amber], ['潮', '#0b2a40', '#e8fbff', T.PAL.tide], ['桜', '#ffd2e6', '#3a1030', T.PAL.sakura]].forEach(([k, bg, fg, ring], i) => {
    const m = part(geo, [gold, new THREE.MeshToonMaterial({ map: T.badge(k, bg, fg, ring), gradientMap: gradientMap() }), gold], { outline: 0.015 });
    m.rotation.x = Math.PI / 2;
    m.position.set((i - 1) * 0.9, i === 1 ? 0.3 : 0, i === 1 ? 0.1 : 0);
    m.rotation.z = (i - 1) * -0.2;
    g.add(m);
  });
  return g;
}

export function dropSeal() {
  const g = new THREE.Group();
  const gold = toon(T.PAL.gold);
  const face = new THREE.MeshToonMaterial({ map: T.seal(), gradientMap: gradientMap() });
  const disc = part(new THREE.CylinderGeometry(2.2, 2.2, 0.42, 96), [gold, face, face], { outline: 0.03 });
  disc.rotation.x = Math.PI / 2;
  g.add(disc);
  for (const z of [-0.22, 0.22]) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.05, 8, 96), toon('#ffd98a'));
    r.position.z = z; g.add(r);
  }
  return g;
}

// ======================================================================= ENVIRONMENT PIECES
export function torii(color = T.PAL.verm) {
  const g = new THREE.Group();
  const red = toon(color), black = toon('#120d1c');
  const pillar = new THREE.CylinderGeometry(0.17, 0.21, 3.5, 20);
  for (const s of [-1, 1]) {
    part(pillar, red, { pos: [1.35 * s, 1.75, 0], parent: g, outline: 0.03 });
    part(new THREE.CylinderGeometry(0.25, 0.27, 0.34, 20), black, { pos: [1.35 * s, 0.17, 0], parent: g, outline: 0.02 });
    part(new THREE.BoxGeometry(2.4, 0.24, 0.32), red, { pos: [1.1 * s, 3.4, 0], rot: [0, 0, s * 0.045], parent: g, outline: 0.03 });
    part(new THREE.BoxGeometry(2.5, 0.13, 0.4), black, { pos: [1.15 * s, 3.57, 0], rot: [0, 0, s * 0.06], parent: g, outline: 0.03 });
  }
  part(new THREE.BoxGeometry(3.5, 0.18, 0.18), red, { pos: [0, 2.8, 0], parent: g, outline: 0.03 });
  part(new THREE.BoxGeometry(0.16, 0.5, 0.14), red, { pos: [0, 3.08, 0], parent: g, outline: 0.02 });
  return g;
}

export function island(r = 2.4, depth = 3.2, top = '#2b2156', rock = '#1b1636') {
  const g = new THREE.Group();
  part(new THREE.CylinderGeometry(r, r * 0.96, 0.34, 40), top, { pos: [0, -0.17, 0], parent: g, outline: 0.03 });
  const cone = new THREE.ConeGeometry(r * 0.95, depth, 14, 4);
  cone.rotateX(Math.PI);
  const p = cone.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y > depth / 2 - 0.01) continue;
    const k = 0.25 * (1 - Math.abs(y) / depth);
    p.setX(i, p.getX(i) * (1 + (Math.sin(i * 12.7) * 0.5) * k));
    p.setZ(i, p.getZ(i) * (1 + (Math.cos(i * 7.1) * 0.5) * k));
  }
  cone.computeVertexNormals();
  part(cone, toon(rock, { flatShading: true }), { pos: [0, -0.34 - depth / 2, 0], parent: g, outline: 0.03 });
  return g;
}
