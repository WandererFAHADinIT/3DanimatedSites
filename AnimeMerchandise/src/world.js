// The world — one continuous camera flight (lets-scroll "continuous walkthrough"
// architecture, rendered live instead of pre-rendered video). Scroll only moves
// time along a single CatmullRom camera path through eight chapters; there are no
// cuts, so every "seam" between chapters is continuous by construction.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as P from './products.js';
import * as T from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);

// Chapter keyframes: camera pose + grade. `shift` > 0 pushes the subject to the
// right of frame on wide screens (copy sits left); < 0 the opposite.
export const KEYS = [
  { name: 'gate', pos: [0, 1.6, 8.6], tgt: [0, 1.75, 0], shift: 2.7, mob: [1.5, -1.5],
    fog: '#1b1446', top: '#04031a', mid: '#1c1552', bot: '#6a2c72', light: '#ff9a52', pc: '#ffd9ec', pm: 0 },
  { name: 'vault', pos: [0, 0.6, -29.5], tgt: [0, 0.4, -40], shift: 2.2, mob: [1.0, 0],
    fog: '#120e30', top: '#03021a', mid: '#151040', bot: '#3c1f5e', light: '#b9a8ff', pc: '#ffe6b0', pm: 1 },
  { name: 'ember', pos: [0.2, 1.6, -80], tgt: [-0.9, 1.9, -91], shift: -1.4, mob: [1.35, -1.2],
    fog: '#2e0c1c', top: '#0c0310', mid: '#330b1e', bot: '#b8361f', light: '#ff5a2e', pc: '#ffb648', pm: 1 },
  { name: 'tide', pos: [2.2, 2.3, -120], tgt: [0, 1.8, -132], shift: 2.4, mob: [1.75, -2.6],
    fog: '#062436', top: '#010812', mid: '#052238', bot: '#1d8a9a', light: '#43e0dc', pc: '#a8fbff', pm: 1 },
  { name: 'sakura', pos: [-0.8, 1.7, -169], tgt: [-0.4, 2.2, -182], shift: -2.4, mob: [1.4, -1.4],
    fog: '#3c1738', top: '#0d0418', mid: '#3a1440', bot: '#ff8fbf', light: '#ff8fbf', pc: '#ffc2dc', pm: 0 },
  { name: 'exhibit', pos: [0, 3.1, -216.5], tgt: [0, 2.7, -230], shift: 2.6, mob: [1.55, -1.6],
    fog: '#0e0b26', top: '#020110', mid: '#0f0b2c', bot: '#3d2a7a', light: '#d6ccff', pc: '#ffffff', pm: 1 },
  { name: 'drop', pos: [0, 2.2, -268], tgt: [0, 2.2, -280], shift: -2.8, mob: [1.75, -0.2],
    fog: '#25100e', top: '#060208', mid: '#2a0e12', bot: '#ff7a2e', light: '#ffb648', pc: '#ffd27a', pm: 1 },
  { name: 'moon', pos: [0, 26, -298], tgt: [0, 27.4, -328], shift: 0, mob: [1, 0],
    fog: '#2a1f52', top: '#0a0828', mid: '#2a1f5a', bot: '#c77aa8', light: '#ffd9ec', pc: '#ffffff', pm: 0 },
];

export function createWorld(canvas, { mobile = false, reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(KEYS[0].fog, 14, 78);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 2000);

  const grades = KEYS.map(k => ({ fog: C(k.fog), top: C(k.top), mid: C(k.mid), bot: C(k.bot), light: C(k.light), pc: C(k.pc), pm: k.pm }));

  // ------------------------------------------------------------------ lights
  const hemi = new THREE.HemisphereLight('#a49cff', '#3a1030', 0.9);
  scene.add(hemi);
  const moonLight = new THREE.DirectionalLight('#dfe4ff', 1.3);
  moonLight.position.set(-6, 10, 8);
  scene.add(moonLight, moonLight.target);
  const accent = new THREE.PointLight('#ff9a52', 22, 30, 2);
  scene.add(accent);
  const rim = new THREE.PointLight('#ffffff', 18, 18, 2);
  scene.add(rim);

  // ------------------------------------------------------------------ sky + stars + moon (camera-locked = infinitely far)
  const skyGroup = new THREE.Group();
  scene.add(skyGroup);
  const skyU = { uTop: { value: grades[0].top.clone() }, uMid: { value: grades[0].mid.clone() }, uBot: { value: grades[0].bot.clone() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uTop,uMid,uBot; varying vec3 vD;
      void main(){ float h = normalize(vD).y;
        vec3 c = mix(uMid, uTop, smoothstep(0.02, 0.55, h));
        c = mix(uBot, c, smoothstep(-0.12, 0.16, h));
        gl_FragColor = vec4(c, 1.); }`,
  }));
  sky.renderOrder = -2;
  skyGroup.add(sky);

  const starCount = mobile ? 900 : 1800;
  const sp = new Float32Array(starCount * 3), ss = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const th = Math.random() * Math.PI * 2, y = Math.pow(Math.random(), 0.7) * 0.95 + 0.03;
    const r = Math.sqrt(1 - y * y);
    sp.set([Math.cos(th) * r * 820, y * 820, Math.sin(th) * r * 820], i * 3);
    ss[i] = Math.random();
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  starGeo.setAttribute('aS', new THREE.BufferAttribute(ss, 1));
  const starU = { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() } };
  const stars = new THREE.Points(starGeo, new THREE.ShaderMaterial({
    uniforms: starU, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aS; uniform float uTime, uPR; varying float vA;
      void main(){ vA = (0.35 + 0.65*abs(sin(uTime*(0.4+aS*1.6) + aS*40.))) * (0.4+aS*0.6);
        gl_PointSize = (1.2 + aS*2.4) * uPR; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(1.,.95,.9), vA*smoothstep(.5,.0,d)); }`,
  }));
  skyGroup.add(stars);

  const moonGroup = new THREE.Group();
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: T.moon(), transparent: true, fog: false, toneMapped: false, depthWrite: false }));
  moon.material.color.setScalar(1.15);
  const moonGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: T.glow(), color: '#ffb6d9', transparent: true, opacity: 0.55, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  moonGlow.scale.setScalar(3.2); moonGlow.position.z = -1;
  moonGroup.add(moonGlow, moon);
  moonGroup.scale.setScalar(105);
  moonGroup.renderOrder = -1;
  scene.add(moonGroup);
  const MOON_OFF = V(0, 95, -430);

  // ------------------------------------------------------------------ water (follows camera, shaded procedurally)
  const waterU = { uTime: { value: 0 }, uFog: { value: grades[0].fog.clone() }, uGlow: { value: grades[0].light.clone() }, uCam: { value: V(0, 0, 0) }, uMoon: { value: V(0, 0, 0) } };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600, 1, 1), new THREE.ShaderMaterial({
    uniforms: waterU, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uFog, uGlow, uCam, uMoon; varying vec3 vW;
      void main(){
        float d = length(vW.xz - uCam.xz);
        float rip = sin(vW.z*1.1 + uTime*1.1 + sin(vW.x*0.35 + uTime*0.3)*2.2)*0.5+0.5;
        rip = smoothstep(0.93, 1., rip) * exp(-d*0.035);
        vec2 g = abs(fract(vW.xz/8.) - .5);
        float grid = smoothstep(0.485, 0.5, max(g.x, g.y)) * exp(-d*0.03) * 0.5;
        // moon path: a vertical streak under the moon
        float streak = exp(-pow((vW.x - uMoon.x)*0.12, 2.)) * smoothstep(0.8, 1., rip*0.6 + 0.6*(sin(vW.z*3.+uTime*2.)*.5+.5)) * 0.6;
        vec3 base = mix(uFog*0.35, uFog*0.7, smoothstep(8., 120., d));
        vec3 c = base + uGlow*(rip*0.55 + grid*0.25) + vec3(1.,.9,.95)*streak*exp(-d*0.01);
        c = mix(c, uFog, smoothstep(30., 260., d));
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -3.2;
  scene.add(water);

  // ------------------------------------------------------------------ chapters
  const chapters = KEYS.map(() => { const g = new THREE.Group(); scene.add(g); return g; });
  const anim = []; // per-frame callbacks (t, dt)

  // ===== 0 — The Gate (hero)
  {
    const g = chapters[0];
    g.add(P.island(2.7, 3.6));
    const fig = P.buildFigure('ember');
    g.add(fig);
    anim.push(t => fig.userData.animate(t));
    const gate = P.torii();
    gate.scale.setScalar(3.1); gate.position.set(0, -3.2, -10);
    g.add(gate);
    // satellite rocks
    for (let i = 0; i < 6; i++) {
      const r = P.island(0.35 + Math.random() * 0.4, 0.8 + Math.random());
      const a = (i / 6) * Math.PI * 2;
      r.position.set(Math.cos(a) * (4.5 + i * 0.4), -0.5 + Math.sin(i * 2) * 1.6, Math.sin(a) * 3 - 3);
      r.userData.p = i;
      g.add(r);
      anim.push(t => { r.position.y += Math.sin(t * 0.8 + i) * 0.002; r.rotation.y = t * 0.1 + i; });
    }
  }

  // ===== 1 — The Vault (floating merchandise constellation)
  const vault = {};
  {
    const g = chapters[1];
    vault.figure = P.buildFigure('ember'); vault.figure.scale.setScalar(0.62);
    vault.manga = P.mangaStack();
    vault.hoodie = P.hoodie('#e8362a', '#0a0816', '#f3ead9'); vault.hoodie.scale.setScalar(0.82);
    vault.poster = P.framedPrint('moon');
    vault.charm = P.starCharm(); vault.charm.scale.setScalar(0.9);
    vault.pins = P.pinSet(); vault.pins.scale.setScalar(0.85);
    for (const k in vault) {
      const holder = new THREE.Group();
      holder.add(vault[k]);
      g.add(holder);
      vault[k] = holder;
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.03, 8, 160), new THREE.MeshBasicMaterial({ color: C('#ffb648').multiplyScalar(1.4), toneMapped: false }));
    halo.position.set(0, 0.4, -49);
    const halo2 = halo.clone(); halo2.scale.setScalar(0.8); halo2.material = halo.material.clone(); halo2.material.color = C('#ff3d2e').multiplyScalar(1.3);
    g.add(halo, halo2);
    const base = Object.values(vault);
    anim.push((t) => {
      vault.figure.children[0].userData.animate(t);
      base.forEach((h, i) => {
        h.children[0].position.y = Math.sin(t * 0.9 + i * 1.7) * 0.12;
        h.children[0].rotation.y = Math.sin(t * 0.35 + i) * 0.45;
      });
      halo.rotation.z = t * 0.05; halo2.rotation.z = -t * 0.07;
    });
  }
  function layoutVault(aspect) {
    const narrow = aspect < 0.9;
    const L = narrow ? {
      figure: [-0.9, 0.0, -40, 0.25], manga: [1.0, 1.1, -38, -0.3], hoodie: [0.9, -1.4, -41, -0.2],
      poster: [-1.0, -2.2, -42, 0.2], charm: [1.2, -3.0, -37.5, 0], pins: [-0.7, 2.2, -43, 0.1],
    } : {
      figure: [-2.6, -1.7, -40, 0.4], pins: [-2.0, 2.6, -44, 0.3], poster: [0.8, 0.9, -44.5, 0.1],
      manga: [2.6, -0.4, -39, -0.5], hoodie: [0.4, -1.9, -41, -0.25], charm: [1.9, -2.6, -37, 0],
    };
    for (const k in L) {
      const [x, y, z, ry] = L[k];
      vault[k].position.set(x, y, z);
      vault[k].rotation.y = ry;
      vault[k].scale.setScalar(narrow ? 0.72 : 1);
    }
  }

  // ===== shared — lanterns (instanced, bloom-hot)
  const lanternSpots = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; lanternSpots.push([Math.cos(a) * (6 + (i % 3)), 0.8 + (i % 4) * 1.1, Math.sin(a) * (3 + (i % 3)) - 7, 0]); }
  const TORII_Z = [];
  for (let z = -44; z >= -71; z -= 4.4) TORII_Z.push(z);
  TORII_Z.forEach(z => { lanternSpots.push([0, 2.55, z, 1], [-3, 1.2, z - 1, 0], [3, 1.2, z - 1, 0]); });
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; lanternSpots.push([Math.cos(a) * 4.2, 2.2 + Math.sin(a) * 4.2, -281, 2]); }
  const skyCount = mobile ? 90 : 170;
  for (let i = 0; i < skyCount; i++) {
    let x = (Math.random() - 0.5) * 60;
    if (Math.abs(x) < 7) x = Math.sign(x || 1) * (7 + Math.random() * 6); // keep the flight corridor clear
    lanternSpots.push([x, Math.random() * 20 - 1, 12 - Math.random() * 340, 3]);
  }
  const lanternGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.4, 12);
  lanternGeo.translate(0, 0, 0);
  const lanterns = new THREE.InstancedMesh(lanternGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), lanternSpots.length);
  const lcol = [C('#ffb648').multiplyScalar(1.7), C('#ff5a2e').multiplyScalar(1.6), C('#ffe2a0').multiplyScalar(1.8)];
  lanternSpots.forEach((s, i) => lanterns.setColorAt(i, lcol[(i * 7) % 3]));
  scene.add(lanterns);
  const dummy = new THREE.Object3D();
  function updateLanterns(t) {
    for (let i = 0; i < lanternSpots.length; i++) {
      const [x, y, z, kind] = lanternSpots[i];
      let yy = y;
      if (kind === 3) yy = ((y + 1 + t * 0.25 + i * 0.37) % 22) - 1;
      else yy = y + Math.sin(t * 1.1 + i) * 0.08;
      dummy.position.set(x + (kind === 3 ? Math.sin(t * 0.2 + i) * 0.5 : 0), yy, z);
      const s = kind === 1 ? 1.5 : kind === 3 ? 0.7 + (i % 5) * 0.12 : 1;
      dummy.scale.set(s, s * (kind === 1 ? 1.4 : 1.15), s);
      dummy.rotation.set(0, i, Math.sin(t + i) * 0.05);
      dummy.updateMatrix();
      lanterns.setMatrixAt(i, dummy.matrix);
    }
    lanterns.instanceMatrix.needsUpdate = true;
  }

  // ===== 2 — Ember Shrine (torii tunnel + fox-fire prints)
  {
    const g = chapters[2];
    TORII_Z.forEach((z, i) => {
      const t = P.torii(i % 3 === 2 ? '#e8322a' : '#ff3d2e');
      t.scale.setScalar(1.6); t.position.set(0, -1.45, z);
      g.add(t);
    });
    for (let z = -42; z >= -98; z -= 1.6) {
      P.part(new THREE.BoxGeometry(2.6 + Math.sin(z) * 0.4, 0.22, 1.2), '#2a2344', { pos: [Math.sin(z * 3) * 0.2, -1.55, z], rot: [0, Math.sin(z) * 0.08, 0], parent: g, outline: 0.02 });
    }
    const fox = P.framedPrint('fox', 2.6, 3.65, '#1a0a10');
    fox.position.set(-2.5, 2.0, -91); fox.rotation.set(0, 0.42, 0.04);
    const fox2 = P.framedPrint('moon', 1.3, 1.82, '#1a0a10');
    fox2.position.set(-0.2, 3.7, -94); fox2.rotation.set(0, 0.1, -0.08);
    const pins = P.pinSet(); pins.position.set(-3.7, -0.1, -88); pins.rotation.y = 0.5; pins.scale.setScalar(0.8);
    g.add(fox, fox2, pins);
    anim.push(t => {
      fox.position.y = 2.0 + Math.sin(t * 0.7) * 0.08;
      fox2.position.y = 3.4 + Math.sin(t * 0.8 + 1) * 0.1;
      pins.rotation.y = 0.5 + Math.sin(t * 0.6) * 0.3;
    });
  }

  // ===== 3 — Tidal Archive (helix of manga volumes)
  {
    const g = chapters[3];
    const helix = new THREE.Group();
    helix.position.set(0, 0, -132);
    const N = mobile ? 26 : 36;
    for (let i = 0; i < N; i++) {
      const a = i * 0.52, y = -2.4 + i * 0.26;
      const v = P.mangaVolume(i);
      v.position.set(Math.cos(a) * 2.8, y, Math.sin(a) * 2.8);
      v.rotation.y = -a + Math.PI / 2 + 0.3;
      v.rotation.z = Math.sin(i) * 0.15;
      v.scale.setScalar(1.1);
      helix.add(v);
    }
    g.add(helix);
    const rings = [];
    [3.6, 5.0, 6.6].forEach((r, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 8, 160), new THREE.MeshBasicMaterial({ color: C('#43e0dc').multiplyScalar(1.4 - i * 0.25), toneMapped: false, transparent: true, opacity: 0.9 }));
      ring.position.set(0, -1.8 + i * 1.6, -132); ring.rotation.x = Math.PI / 2 + 0.1 * i;
      g.add(ring); rings.push(ring);
    });
    const print = P.framedPrint('moon', 1.6, 2.24, '#06141c');
    print.position.set(-4.2, 1.6, -137); print.rotation.y = 0.5;
    g.add(print);
    anim.push(t => {
      helix.rotation.y = t * 0.12;
      rings.forEach((r, i) => { r.rotation.z = t * (0.1 + i * 0.05); r.position.y = -1.8 + i * 1.6 + Math.sin(t + i) * 0.2; });
      print.position.y = 1.6 + Math.sin(t * 0.7) * 0.1;
    });
  }

  // ===== 4 — Sakura Static (blossom tree + floating apparel)
  {
    const g = chapters[4];
    const isl = P.island(3.4, 4.2, '#3b1a44', '#241234');
    isl.position.set(1.2, -1.4, -188); g.add(isl);
    const bark = P.toon('#3a1a3a'), bloomA = P.toon('#ff9cc6'), bloomB = P.toon('#ffd2e6');
    const blob = new THREE.IcosahedronGeometry(1, 1);
    const up = V(0, 1, 0);
    const branch = (from, dir, len, r, d) => {
      const to = from.clone().addScaledVector(dir, len);
      const geo = new THREE.CylinderGeometry(r * 0.7, r, len, 8);
      const m = P.part(geo, bark, { outline: 0.025 });
      m.position.copy(from).lerp(to, 0.5);
      m.quaternion.setFromUnitVectors(up, dir.clone().normalize());
      g.add(m);
      if (d >= 4) {
        for (let k = 0; k < 3; k++) {
          const b = P.part(blob, k % 2 ? bloomA : bloomB, { outline: 0.03 });
          b.position.copy(to).add(V(Math.sin(k * 2.1 + d) * 0.6, Math.cos(k * 1.3) * 0.4, Math.cos(k * 2.7 + d) * 0.6));
          b.scale.setScalar(0.55 + ((k + d) % 3) * 0.18);
          g.add(b);
        }
        return;
      }
      const n = d < 1 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + d * 1.3;
        const nd = dir.clone().add(V(Math.cos(a) * 0.75, 0.1, Math.sin(a) * 0.55)).normalize();
        branch(to, nd, len * 0.72, r * 0.62, d + 1);
      }
    };
    branch(V(1.2, -1.5, -188), V(0.05, 1, 0), 3.2, 0.5, 0);
    const hood = P.hoodie('#ffd2e6', '#3a1030', '#ff3f8f');
    hood.position.set(-2.6, 1.8, -181); hood.rotation.y = 0.35; hood.scale.setScalar(0.9);
    const shirt = P.tee();
    shirt.position.set(-0.4, 3.9, -184); shirt.rotation.set(0, -0.2, 0.08); shirt.scale.setScalar(0.85);
    g.add(hood, shirt);
    anim.push(t => {
      hood.position.y = 1.8 + Math.sin(t * 0.8) * 0.12; hood.rotation.y = 0.35 + Math.sin(t * 0.4) * 0.18;
      shirt.position.y = 3.9 + Math.sin(t * 0.9 + 2) * 0.12; shirt.rotation.y = -0.2 + Math.sin(t * 0.5 + 1) * 0.2;
    });
  }

  // ===== 5 — The Exhibition (interactive centerpiece)
  const ex = {};
  {
    const g = chapters[5];
    const isl = P.island(3.6, 4.5, '#221b4a');
    isl.position.set(0, 0, -230); g.add(isl);
    ex.turn = new THREE.Group(); ex.turn.position.set(0, 0, -230); g.add(ex.turn);
    ex.fig = P.buildFigure('ember'); ex.fig.scale.setScalar(1.45);
    ex.turn.add(ex.fig);
    // glass vitrine with fresnel rim
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 6.4, 64, 1, true), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      uniforms: { uC: { value: C('#bfb4ff') }, uTime: { value: 0 } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vY = position.y; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uC; uniform float uTime; varying vec3 vN; varying vec3 vV; varying float vY;
        void main(){ float f = pow(1. - abs(dot(vN, vV)), 3.); float scan = smoothstep(.97,1.,sin(vY*2.2 - uTime*1.6)*.5+.5)*.35;
          gl_FragColor = vec4(uC*(0.9+scan*1.6), f*.32 + scan*.18 + .015); }`,
    }));
    glass.position.set(0, 3.2, -230);
    ex.glass = glass;
    g.add(glass);
    ex.rings = [];
    [2.7, 3.1, 3.5].forEach((r, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, i === 1 ? 0.05 : 0.02, 8, 128, i === 2 ? Math.PI * 1.3 : Math.PI * 2),
        new THREE.MeshBasicMaterial({ color: C(i === 1 ? '#ff3d2e' : '#d6ccff').multiplyScalar(1.5), toneMapped: false }));
      ring.position.set(0, 0.12 + i * 0.02, -230); ring.rotation.x = -Math.PI / 2;
      g.add(ring); ex.rings.push(ring);
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 14, 48, 1, true), new THREE.MeshBasicMaterial({ map: T.glow(), color: '#9f8cff', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beam.position.set(0, 7, -230);
    g.add(beam);
    ex.rot = 0; ex.vel = 0;
    anim.push((t, dt) => {
      ex.fig.userData.animate(t);
      ex.rot += ex.vel * dt; ex.vel *= Math.pow(0.04, dt);
      ex.turn.rotation.y = ex.rot + (reduced ? 0 : t * 0.12);
      glass.material.uniforms.uTime.value = t;
      ex.rings.forEach((r, i) => r.rotation.z = t * (i % 2 ? -0.3 : 0.2));
    });
  }
  // hotspots in figure-local space
  ex.spots = { sculpt: V(0.35, 3.4, 0.2), katana: V(-0.7, 2.6, -0.4), tails: V(0.1, 1.9, -1.3), base: V(0, 0.32, 1.25) };

  // ===== 6 — The Drop (seal + last train)
  const drop = {};
  {
    const g = chapters[6];
    drop.seal = P.dropSeal(); drop.seal.position.set(0, 2.2, -281);
    g.add(drop.seal);
    const rays = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial({ map: T.glow('rgba(255,200,120,1)'), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    rays.position.set(0, 2.2, -283);
    g.add(rays);
    // elevated rail + train crossing the horizon
    const railY = -0.6, railZ = -306;
    P.part(new THREE.BoxGeometry(260, 0.25, 0.8), '#151030', { pos: [0, railY - 0.5, railZ], parent: g, outline: 0 });
    for (let x = -120; x <= 120; x += 10) P.part(new THREE.BoxGeometry(0.5, 3, 0.5), '#151030', { pos: [x, railY - 2.1, railZ], parent: g, outline: 0 });
    const train = new THREE.Group();
    const carBody = P.toon('#1d1840');
    const winMat = new THREE.MeshBasicMaterial({ color: C('#ffd27a').multiplyScalar(2.2), toneMapped: false });
    const winGeo = new THREE.PlaneGeometry(0.5, 0.3);
    for (let c = 0; c < 9; c++) {
      const car = P.part(new THREE.BoxGeometry(3.4, 0.8, 0.9), carBody, { pos: [c * 3.6, railY, railZ], parent: train, outline: 0.015 });
      for (let w = 0; w < 5; w++) {
        const win = new THREE.Mesh(winGeo, winMat);
        win.position.set(-1.25 + w * 0.62, 0.08, 0.46);
        car.add(win);
      }
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), new THREE.MeshBasicMaterial({ color: C('#ffffff').multiplyScalar(3), toneMapped: false }));
    head.position.set(8 * 3.6 + 1.8, railY, railZ + 0.3);
    train.add(head);
    g.add(train);
    anim.push((t) => {
      drop.seal.rotation.y = Math.sin(t * 0.5) * 0.55;
      drop.seal.position.y = 2.2 + Math.sin(t * 0.8) * 0.12;
      rays.rotation.z = t * 0.05;
      train.position.x = ((t * 7) % 200) - 140;
    });
  }

  // ===== 7 — Moonrise (footer): clouds
  {
    const g = chapters[7];
    const ct = T.cloud();
    for (let i = 0; i < 22; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, color: i % 2 ? '#ffd0e6' : '#b9a8ff', transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
      s.position.set((Math.random() - 0.5) * 80, 14 + Math.random() * 18, -300 - Math.random() * 90);
      s.scale.set(26 + Math.random() * 20, 10 + Math.random() * 6, 1);
      g.add(s);
    }
  }

  // ------------------------------------------------------------------ particles (petals / sparks / bubbles, camera-wrapped)
  const pCount = mobile ? 420 : 1000;
  const pGeo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  const seeds = new Float32Array(pCount * 4);
  for (let i = 0; i < pCount * 4; i++) seeds[i] = Math.random();
  pGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  pGeo.instanceCount = pCount;
  const pU = { uTime: { value: 0 }, uCam: { value: V(0, 0, 0) }, uColor: { value: C('#ffd9ec') }, uMode: { value: 0 }, uDensity: { value: 0.6 } };
  const particles = new THREE.Mesh(pGeo, new THREE.ShaderMaterial({
    uniforms: pU, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `attribute vec4 aSeed; uniform float uTime, uMode, uDensity; uniform vec3 uCam; varying vec2 vUv; varying float vA;
      mat3 rot(vec3 a){ float cx=cos(a.x),sx=sin(a.x),cy=cos(a.y),sy=sin(a.y),cz=cos(a.z),sz=sin(a.z);
        return mat3(cy*cz, cy*sz, -sy, sx*sy*cz-cx*sz, sx*sy*sz+cx*cz, sx*cy, cx*sy*cz+sx*sz, cx*sy*sz-sx*cz, cx*cy); }
      void main(){
        vUv = uv;
        vec3 box = vec3(36., 18., 36.);
        float t = uTime * (0.5 + aSeed.w);
        vec3 p = (aSeed.xyz - .5) * box;
        float fall = mix(1.1, -0.6, step(.5, uMode));          // petals fall, sparks rise
        p += vec3(sin(t*.7 + aSeed.x*30.)*1.6 + t*.6, -t*fall, cos(t*.5 + aSeed.z*20.)*1.4);
        p = mod(p - uCam + box*.5, box) - box*.5 + uCam;
        float s = mix(0.16, 0.07, step(.5, uMode)) * (0.6 + aSeed.y*0.9);
        vec3 lp = position * vec3(s, s*mix(.65, 1., step(.5,uMode)), s);
        lp = rot(vec3(t*1.3+aSeed.x*6., t*.9+aSeed.y*6., t*.6)) * lp;
        vA = step(aSeed.w, uDensity) * smoothstep(18., 6., length(p - uCam));
        gl_Position = projectionMatrix * viewMatrix * vec4(p + lp, 1.);
      }`,
    fragmentShader: `uniform vec3 uColor; uniform float uMode; varying vec2 vUv; varying float vA;
      void main(){
        vec2 q = vUv - .5;
        float petal = smoothstep(.5, .42, length(q*vec2(1.,1.5))) * (1. - smoothstep(.06,.0, abs(q.x))*step(.3, q.y));
        float spark = smoothstep(.5, .0, length(q));
        float a = mix(petal, spark*spark, step(.5, uMode)) * vA;
        if (a < .01) discard;
        vec3 c = uColor * mix(1., 2.6, step(.5, uMode));
        gl_FragColor = vec4(c, a * .9);
      }`,
  }));
  particles.frustumCulled = false;
  scene.add(particles);

  // ------------------------------------------------------------------ post
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), mobile ? 0.45 : 0.55, 0.5, 0.93);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ------------------------------------------------------------------ camera path
  let posCurve, tgtCurve, aspect = 1;
  function buildPath() {
    const wide = clamp((aspect - 0.95) / 0.75, 0, 1);
    const port = clamp((1.05 - aspect) / 0.45, 0, 1);
    const pos = [], tgt = [];
    KEYS.forEach(k => {
      const p = V(...k.pos), t = V(...k.tgt);
      const fwd = t.clone().sub(p).normalize();
      const right = fwd.clone().cross(V(0, 1, 0)).normalize();
      // shift framing: move camera + target left so the subject lands right (or vice versa)
      const sh = right.multiplyScalar(-k.shift * wide);
      p.add(sh); t.add(sh);
      // portrait: pull back + raise subject above the copy
      const back = 1 + (k.mob[0] - 1) * port;
      p.copy(t.clone().add(p.clone().sub(t).multiplyScalar(back)));
      t.y += k.mob[1] * port;
      pos.push(p); tgt.push(t);
    });
    posCurve = new THREE.CatmullRomCurve3(pos, false, 'centripetal');
    tgtCurve = new THREE.CatmullRomCurve3(tgt, false, 'centripetal');
  }

  function resize(w, h) {
    aspect = w / h;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = aspect;
    camera.fov = aspect < 0.8 ? 52 : 40;
    camera.updateProjectionMatrix();
    starU.uPR.value = renderer.getPixelRatio();
    layoutVault(aspect);
    buildPath();
  }

  // ------------------------------------------------------------------ frame
  const tmp = { a: new THREE.Color(), b: new THREE.Color() };
  const P0 = V(0, 0, 0), T0 = V(0, 0, 0);
  const lerpCol = (out, key, i, f) => out.copy(grades[i][key]).lerp(grades[Math.min(i + 1, grades.length - 1)][key], f);
  let time = 0;

  function update(dt, st) {
    time += reduced ? dt * 0.35 : dt;
    const K = KEYS.length - 1;
    const idx = clamp(st.idx, 0, K);
    const u = idx / K;
    P0.copy(posCurve.getPoint(u));
    T0.copy(tgtCurve.getPoint(u));

    // exhibition: orbit the vitrine as you scroll through it
    const w5 = clamp(1 - Math.abs(idx - 5) * 1.2, 0, 1);
    if (w5 > 0) {
      const a = (st.exLocal - 0.5) * 1.3 * smooth(w5);
      const d = P0.clone().sub(T0); d.applyAxisAngle(V(0, 1, 0), a);
      P0.copy(T0).add(d);
    }
    // breathing + pointer parallax
    P0.x += st.px * 0.45 + Math.sin(time * 0.4) * 0.06;
    P0.y += -st.py * 0.25 + Math.sin(time * 0.55) * 0.05;
    camera.position.copy(P0);
    camera.lookAt(T0);

    // grade
    const i = Math.min(Math.floor(idx), K - 1), f = smooth(idx - i);
    lerpCol(scene.fog.color, 'fog', i, f);
    lerpCol(skyU.uTop.value, 'top', i, f);
    lerpCol(skyU.uMid.value, 'mid', i, f);
    lerpCol(skyU.uBot.value, 'bot', i, f);
    lerpCol(accent.color, 'light', i, f);
    lerpCol(pU.uColor.value, 'pc', i, f);
    waterU.uFog.value.copy(scene.fog.color);
    waterU.uGlow.value.copy(accent.color);
    const near = Math.round(idx);
    pU.uMode.value = grades[near].pm;
    pU.uDensity.value = near === 4 ? 1 : near === 0 ? 0.55 : near === 7 ? 0.25 : 0.4;
    pU.uCam.value.copy(camera.position);
    pU.uTime.value = time;
    // footer: open the fog so the moon + clouds breathe
    scene.fog.far = 78 + clamp(idx - 6, 0, 1) * 160;

    accent.position.copy(T0).add(V(-2.5, 3, 3));
    rim.position.copy(T0).add(V(2.5, 2.5, -4));
    moonLight.position.copy(camera.position).add(V(-6, 10, 8));
    moonLight.target.position.copy(T0);

    skyGroup.position.copy(camera.position);
    moonGroup.position.copy(camera.position).add(MOON_OFF);
    moonGroup.lookAt(camera.position);
    starU.uTime.value = time;
    water.position.x = camera.position.x; water.position.z = camera.position.z;
    waterU.uCam.value.copy(camera.position);
    waterU.uMoon.value.copy(moonGroup.position);
    waterU.uTime.value = time;

    // cull chapters that are far from the camera
    chapters.forEach((g, k) => { g.visible = Math.abs(idx - k) < 1.75 || (k === 2 && idx > 0.6 && idx < 3.6); });

    updateLanterns(time);
    for (const fn of anim) fn(time, dt);
    composer.render(dt);
  }

  // ------------------------------------------------------------------ API
  const v = V(0, 0, 0), camDir = V(0, 0, 0);
  function project(obj, local) {
    v.copy(local);
    obj.localToWorld(v);
    camera.getWorldDirection(camDir);
    const behind = v.clone().sub(camera.position).dot(camDir) < 0;
    v.project(camera);
    return { x: (v.x * 0.5 + 0.5), y: (-v.y * 0.5 + 0.5), visible: !behind && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 };
  }

  return {
    resize, update, renderer,
    vault, ex, drop,
    projectVault(key) {
      const h = vault[key];
      const tip = { figure: V(1.2, 3.4, 0), manga: V(1.1, 1.9, 0), hoodie: V(1.6, 1.6, 0), poster: V(0.9, 1.15, 0), charm: V(0.6, 0.7, 0), pins: V(1.2, 0.6, 0) }[key];
      return project(h.children[0], tip);
    },
    projectSpot(name) { return project(ex.fig, ex.spots[name]); },
    setColorway(name) { ex.fig.userData.setColorway(name); },
    spin(v) { ex.vel += v; },
  };
}
