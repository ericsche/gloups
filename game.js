{
const $ = id => document.getElementById(id), PI = Math.PI, rnd = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Sauvegarde ---------- */
const save = { stars: {}, best: {}, skin: 0, mute: false, seen: false };
try { Object.assign(save, JSON.parse(localStorage.getItem('gloups') || '{}')); } catch {}
const store = () => { try { localStorage.setItem('gloups', JSON.stringify(save)); } catch {} };
const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);

const SKINS = [
  { name: 'Rouge', need: 0, lip: '#e3132f', pit: '#a3082a', tongue: '#ff6f8f', tooth: '#fffdf5' },
  { name: 'Bonbon', need: 3, lip: '#ff7ac0', pit: '#a81d78', tongue: '#ffc1e2', tooth: '#fffdf5' },
  { name: 'Vampire', need: 6, lip: '#3a1747', pit: '#8f0a24', tongue: '#e8294b', tooth: '#fff', fang: 1 },
  { name: 'Monstre', need: 10, lip: '#4fc23a', pit: '#2a5d1b', tongue: '#b55cff', tooth: '#fff6b8', fang: 2 },
  { name: 'Trésor', need: 14, lip: '#ffc21f', pit: '#9b3b06', tongue: '#ff5d73', tooth: '#ffe58a' },
];

/* ---------- Son (synthétisé, aucun fichier) ---------- */
let ac;
const wake = () => { if (save.mute) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch {} };
function tone(f0, f1, d, type = 'sine', vol = .2, at = 0) {
  if (!ac || save.mute || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
const snd = {
  eat(s, combo) { const b = 520 / Math.sqrt(s + .4) * Math.pow(2, Math.min(combo, 14) / 14); tone(b * 1.5, b * .7, .12, 'sine', .22); if (s > 1.4) { tone(130, 45, .3, 'triangle', .35); tone(80, 40, .16, 'square', .06, .12); } },
  grow() { tone(95, 150, .16, 'sawtooth', .1); tone(150, 62, .5, 'sawtooth', .11, .14); [523, 659, 784].forEach((f, i) => tone(f, f, .2, 'triangle', .13, .5 + i * .08)); },
  bonus() { [659, 880, 1318].forEach((f, i) => tone(f, f, .16, 'triangle', .16, i * .06)); },
  no() { tone(170, 110, .14, 'square', .06); },
  win() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, f, .28, 'triangle', .18, i * .12)); },
};

/* ---------- Scène ---------- */
const canvas = $('c');
let gl;
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { document.querySelector('#home p').textContent = "La 3D est désactivée dans ce navigateur : active WebGL ou essaie un autre navigateur."; throw 0; }
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 1, 400);
scene.background = new THREE.Color();
scene.add(new THREE.HemisphereLight('#ffffff', '#c9a7b8', 1.9));
const sun = new THREE.DirectionalLight('#fff4de', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(sun, sun.target);

// Trou : tous les matériaux du sol sont percés à l'emplacement de la bouche
const hole = { value: new THREE.Vector4(0, 0, 1, 1) }, WX = 1.12, WZ = .9;
function pierce(mat) {
  mat.onBeforeCompile = s => {
    s.uniforms.uHole = hole;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;uniform vec4 uHole;').replace('void main() {', 'void main() {\nif(length((vG-uHole.xy)/uHole.zw)<1.)discard;');
  };
  return mat;
}
const tex = document.createElement('canvas'), S = tex.width = tex.height = 1536, map = new THREE.CanvasTexture(tex);
map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(H * 2, H * 2), pierce(new THREE.MeshLambertMaterial({ map })));
floor.rotation.x = -PI / 2; floor.receiveShadow = true;
const frameShape = new THREE.Shape([[-200, -200], [200, -200], [200, 200], [-200, 200]].map(p => new THREE.Vector2(...p)));
frameShape.holes.push(new THREE.Path([[-H, -H], [-H, H], [H, H], [H, -H]].map(p => new THREE.Vector2(...p))));
const outer = new THREE.Mesh(new THREE.ShapeGeometry(frameShape), pierce(new THREE.MeshLambertMaterial()));
outer.rotation.x = -PI / 2; outer.receiveShadow = true; scene.add(floor, outer);
// Bordure du terrain
const rimMat = new THREE.MeshLambertMaterial({ color: '#fffaf0' });
for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(H * 2 + 1.2, .3, .6), rimMat); m.position.set([0, 0, 1, -1][i] * (H + .3), .15, [1, -1, 0, 0][i] * (H + .3)); if (i > 1) m.rotation.y = PI / 2; m.receiveShadow = true; scene.add(m); }

/* ---------- La bouche ---------- */
const mouth = new THREE.Group(), jaw = new THREE.Group(); mouth.add(jaw); scene.add(mouth);
function lipGeo() {
  const P = [], I = [], n = 96, k = 12, g = new THREE.BufferGeometry();
  for (let i = 0; i <= n; i++) {
    const t = i / n * 2 * PI, s = Math.sin(t), top = s < 0, d = Math.abs(Math.atan2(Math.cos(t), -s)); // d = 0 au centre de la lèvre du haut
    let w = .1 + .15 * Math.pow(Math.abs(s), .8);
    if (top) w *= 1 - .42 * Math.exp(-((d / .13) ** 2)) + .22 * Math.exp(-(((d - .42) / .22) ** 2)); else w *= 1.12;
    for (let j = 0; j <= k; j++) { const p = -PI * .35 + j / k * PI * 1.35, r = 1 + w * (1 - Math.cos(p)) - .015; P.push(Math.cos(t) * r, Math.sin(p) * (.09 + w * .75), s * r); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const lipM = new THREE.MeshPhysicalMaterial({ roughness: .28, clearcoat: .8, clearcoatRoughness: .25, side: THREE.DoubleSide });
const lips = new THREE.Mesh(lipGeo(), lipM); lips.castShadow = true;
const pitGeo = new THREE.CylinderGeometry(1, .72, 2.2, 40, 6, true); pitGeo.translate(0, -1.1, 0);
const pitM = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }), pit = new THREE.Mesh(pitGeo, pitM);
const bottom = new THREE.Mesh(new THREE.CircleGeometry(.75, 30), new THREE.MeshBasicMaterial({ color: '#1d0208' })); bottom.rotation.x = -PI / 2; bottom.position.y = -2.18;
const tongueM = new THREE.MeshPhysicalMaterial({ roughness: .4, clearcoat: .5 }), tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), tongueM);
const toothM = new THREE.MeshPhysicalMaterial({ roughness: .25, clearcoat: .6 }), teeth = new THREE.Group();
jaw.add(lips, pit, bottom, tongue, teeth);
function setSkin(i) {
  const k = SKINS[i]; save.skin = i; lipM.color.set(k.lip); tongueM.color.set(k.tongue); toothM.color.set(k.tooth);
  const a = new THREE.Color(k.pit), b = new THREE.Color('#1d0208'), c = new THREE.Color(), p = pitGeo.attributes.position, col = [];
  for (let j = 0; j < p.count; j++) { c.copy(a).lerp(b, clamp(-p.getY(j) / 1.7, 0, 1)); col.push(c.r, c.g, c.b); }
  pitGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  teeth.clear();
  const add = (t, y, w, h, up, fang) => { const g = fang ? new THREE.ConeGeometry(w * .62, h, 12) : new THREE.CapsuleGeometry(w * .5, h - w * .7, 4, 12), m = new THREE.Mesh(g, toothM); m.position.set(Math.cos(t) * .92, y, Math.sin(t) * .92); m.rotation.y = -t + PI / 2; m.scale.z = .55; if (fang && !up) m.rotation.x = PI; teeth.add(m); };
  if (k.fang === 2) { for (let j = 0; j < 9; j++) add(PI * (1.14 + j * .09), -.12, .26, .4, 0, 1); for (let j = 0; j < 7; j++) add(PI * (.2 + j * .1), .02, .24, .36, 1, 1); }
  else { for (let j = 0; j < 8; j++) add(PI * (1.185 + j * .09), j === 1 || j === 6 ? (k.fang ? -.2 : -.1) : -.1, .27, k.fang && (j === 1 || j === 6) ? .58 : .36, 0, k.fang && (j === 1 || j === 6)); for (let j = 0; j < 6; j++) add(PI * (.275 + j * .09), -.03, .24, .28, 1); }
}

/* ---------- Objets instanciés ---------- */
const itemM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide }); itemM.shadowSide = THREE.FrontSide;
// Un objet trop gros placé devant la bouche devient ajouré, pour ne jamais la perdre de vue
const peek = { value: new THREE.Vector4() }, peekR = { value: 1 };
itemM.onBeforeCompile = s => {
  s.uniforms.uPeek = peek; s.uniforms.uPeekR = peekR;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBig;uniform float uPeekR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBig=step(uPeekR*1.01,length(instanceMatrix[1].xyz));');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBig;uniform vec4 uPeek;').replace('void main() {', 'void main() {\nif(vBig>.5&&gl_FragCoord.z<uPeek.w&&distance(gl_FragCoord.xy,uPeek.xy)<uPeek.z&&mod(floor(gl_FragCoord.x/2.)+floor(gl_FragCoord.y/2.),2.)+mod(floor(gl_FragCoord.y/2.),2.)>.5)discard;');
};
let pools = [], items = [], G = null;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function put(it) {
  Q.setFromAxisAngle(UP, it.rot);
  if (it.tilt) { V2.set(it.tz, 0, -it.tx).normalize(); Q2.setFromAxisAngle(V2, it.tilt); Q.premultiply(Q2); }
  const s = it.gone ? 0 : it.s * it.k, q = it.sq;
  it.mesh.setMatrixAt(it.i, M4.compose(V.set(it.x, it.y, it.z), Q, V2.set(s * (1 + q * .5), s * (1 - q), s * (1 + q * .5)))); it.mesh.instanceMatrix.needsUpdate = true;
}
// Miettes
const CR = 140, crumbM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), CR), crumbs = Array.from({ length: CR }, () => ({ t: 0 })); crumbM.frustumCulled = false; scene.add(crumbM); let ci = 0;
const PAL = ['#ff5f5f', '#ffce3a', '#fffaf0', '#ff8a00', '#6cc644', '#4dd2ff'].map(c => new THREE.Color(c));
const crumb = (n, s) => { for (let i = 0; i < n; i++) { const c = crumbs[ci = (ci + 1) % CR], a = rnd(PI * 2), v = rnd(4, 1.5) * Math.sqrt(s + .4); Object.assign(c, { t: .7, x: me.x, y: 0, z: me.z, a: Math.cos(a) * v, b: rnd(9, 5) * Math.sqrt(s + .3), c: Math.sin(a) * v, s: rnd(.2, .08) * (1 + s * .5) }); crumbM.setColorAt(ci, PAL[Math.random() * 6 | 0]); } crumbM.instanceColor.needsUpdate = true; };

/* ---------- Construction d'un niveau ---------- */
const me = { x: 0, z: 0, vx: 0, vz: 0, R: 1, shown: 1, chew: 0, pulse: 0, turbo: 0, magnet: 0 };
const PAR = [100, 100, 100, 100, 120, 100]; // secondes pour 3 étoiles
function build(n, demo) {
  for (const p of pools) { scene.remove(p); p.dispose(); }
  pools = []; items = [];
  const L = makeLevel(n), gi = L.ground ?? n, c = tex.getContext('2d'); c.save(); GROUNDS[gi](c, S, S / (2 * H)); c.restore(); map.needsUpdate = true;
  scene.background.set(L.outer); outer.material.color.set(L.outer);
  const busy = [[0, 0, 3.2]], paths = new Set();
  if (L.belt) paths.add(L.belt); if (L.roads) { paths.add(9); paths.add(19.5); }
  L.tiers.flat().forEach(g => { if (g[3] === 'loop') paths.add(g[4] || L.belt || (L.roads ? 9 : 17)); });
  const onPath = (x, z, r) => [...paths].some(a => Math.abs(Math.max(Math.abs(x), Math.abs(z)) - a) < r + (L.roads ? 2 : 1.3));
  const free = (x, z, r, gap) => Math.abs(x) < H - r - .3 && Math.abs(z) < H - r - .3 && !onPath(x, z, r) && !busy.some(b => (b[0] - x) ** 2 + (b[1] - z) ** 2 < (b[2] + r + gap) ** 2);
  const spot = (r, gap, near) => { for (let i = 0; i < 500; i++) { const q = near ? Math.min(1, .35 + i / 200) : 1, x = rnd(-H, H) * q, z = rnd(-H, H) * q; if (free(x, z, r, gap * Math.max(0, 1 - i / 250))) return [x, z]; } return [rnd(-H, H) * .8, rnd(-H, H) * .8]; };
  const far = (s, k) => { let p; for (let i = 0; i < 30; i++) { p = spot(s, k > 1 ? .5 : .2, k < 1); if (k < 3 || Math.hypot(...p) > 8 + s) break; } return p; }; // les géants naissent loin du départ
  const loopN = {};
  const mk = (m, s, tier, x, z, o) => { const it = { m, s, tier, x, z, y: 0, h: MODELS[m].userData.h * s, rot: 0, k: 1, sq: 0, tilt: 0, tx: 0, tz: 1, st: 0, vy: 0, ph: rnd(9), ...o }; items.push(it); return it; };
  // Des plus gros aux plus petits, pour que chacun trouve sa place
  for (let k = 4; k >= 0; k--) for (const [m, count, s, mv, arg] of L.tiers[k]) {
    if (mv === 'loop') { const a = arg || L.belt || (L.roads ? 9 : 17), dir = L.roads ? (count % 2 ? 1 : -1) : 1; loopN[a] = (loopN[a] || 0) + .37; for (let i = 0; i < count; i++) mk(m, s, k, 0, 0, { mv, a: a + (L.roads ? dir * 1 : 0), d: (i + loopN[a]) / count * 8 * a, v: dir * (L.roads ? 3 : 1.7) }); continue; }
    if (mv === 'orbit') { for (let i = 0; i < count; i++) { const R = [7, 12, 17, 22][(i + k) % 4]; mk(m, s, k, 0, 0, { mv, a: R + rnd(-.8, .8), d: rnd(PI * 2), v: (1.1 + rnd(.5)) / R * ((i + k) % 2 ? 1 : -1) }); } continue; }
    if (mv === 'pile') { for (let i = 0; i < count; i += 3) { const [x, z] = spot(s, .3, 1), col = []; busy.push([x, z, s]); for (let j = 0; j < Math.min(3, count - i); j++) { const it = mk(m, s, k, x + rnd(-.06, .06), z + rnd(-.06, .06), { rot: rnd(6), col }); it.y = col.reduce((q, b) => q + b.h, 0); col.push(it); } } continue; }
    // Les petits se rangent en groupes (ligne, cercle, carré)
    if (k === 0 && !mv) { let left = count; while (left > 0) { const q = Math.min(left, [3, 4, 5, 6][Math.random() * 4 | 0]), form = Math.random() * 3 | 0, r = s * (form === 1 ? q * .42 + .9 : form === 0 ? q * 1.1 : 2.3), [x, z] = spot(r, .1, 1), a = rnd(PI); busy.push([x, z, r]);
      for (let i = 0; i < q; i++) { let u, v; if (form === 0) { u = (i - (q - 1) / 2) * s * 2.15; v = 0; } else if (form === 1) { u = Math.cos(i / q * 2 * PI) * s * q * .42; v = Math.sin(i / q * 2 * PI) * s * q * .42; } else { u = (i % 2 - .5) * s * 2.2; v = ((i >> 1) - 1) * s * 2.2; } mk(m, s, k, clamp(x + u * Math.cos(a) - v * Math.sin(a), -H + s, H - s), clamp(z + u * Math.sin(a) + v * Math.cos(a), -H + s, H - s), { rot: a + (form === 1 ? -i / q * 2 * PI : 0) }); } left -= q; } continue; }
    for (let i = 0; i < count; i++) { const [x, z] = far(s, k); busy.push([x, z, s * (mv ? .5 : 1)]); mk(m, s * rnd(1.04, .94), k, x, z, { mv, rot: mv ? rnd(PI * 2) : L.roads ? (Math.random() * 4 | 0) * PI / 2 : rnd(-.6, .6), a: rnd(PI * 2) }); }
  }
  // Taille de bouche exigée et points nécessaires pour chaque palier : toujours atteignables
  const need = L.tiers.map(t => Math.max(...t.map(g => g[2] * 1.05))), pts = k => 3 ** k, th = []; let sum = 0;
  for (let k = 0; k < 5; k++) { sum += items.filter(i => i.tier === k).length * pts(k); th.push(sum * .62); }
  const R = [Math.max(.95, need[0] * 1.08), ...need.slice(1).map(x => x * 1.06), need[4] * 1.25];
  // Pluies d'objets en cours de niveau
  const small = L.tiers[0];
  for (let w = 0; w < 2; w++) for (let i = 0; i < 14; i++) { const g = small[(i + w) % (w ? small.length : 1)]; mk(g[0], g[2] * (w ? 2.1 : 1.3), 0, 0, 0, { st: 3, wave: w, delay: i * .11, rain: 1, gone: 1 }); }
  // Bonus
  for (const m of ['piment', 'aimant', 'piment', 'aimant']) { const [x, z] = spot(1, .1); mk(m, .85, 0, x, z, { mv: 'bonus', bonus: m }); }
  const by = {}; items.forEach(i => (by[i.m] ||= []).push(i));
  for (const m in by) { const mesh = new THREE.InstancedMesh(MODELS[m], itemM, by[m].length); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; by[m].forEach((it, i) => { it.mesh = mesh; it.i = i; }); scene.add(mesh); pools.push(mesh); }
  G = { n, L, demo, th, R, pts: 0, tier: 0, t: 0, eaten: 0, total: items.filter(i => !i.bonus).length, combo: 0, ct: 0, waves: 0, on: true, tb: 0 };
  Object.assign(me, { x: 0, z: 0, vx: 0, vz: 0, R: R[0], shown: R[0] * .2, turbo: 0, magnet: 0 });
  items.forEach(it => { move(it, 0); put(it); });
}

/* ---------- Mouvements des objets ---------- */
function move(it, dt) {
  it.ph += dt;
  if (it.mv === 'loop') {
    const a = it.a, P = 8 * a; it.d = (it.d + it.v * dt + P) % P; const e = it.d / (2 * a) | 0, u = it.d % (2 * a) - a;
    [it.x, it.z] = [[u, -a], [a, u], [-u, a], [-a, -u]][e];
    const want = [0, -PI / 2, PI, PI / 2][e] + (it.v < 0 ? PI : 0); let df = (want - it.rot) % (2 * PI); if (df > PI) df -= 2 * PI; if (df < -PI) df += 2 * PI; it.rot += dt ? df * Math.min(1, dt * 7) : df;
  } else if (it.mv === 'orbit') { it.d += it.v * dt; it.x = Math.cos(it.d) * it.a; it.z = Math.sin(it.d) * it.a; it.rot += dt * .7; it.y = .15 + Math.sin(it.ph * 2) * .12; }
  else if (it.mv === 'walk' || it.mv === 'hop') {
    const dx = it.x - me.x, dz = it.z - me.z, d = Math.hypot(dx, dz), scared = it.s <= me.R && d < me.R + 3.5;
    if (scared) it.a = Math.atan2(dz, dx) + Math.sin(it.ph * 3) * .5; else if (Math.random() < dt * .5) it.a += rnd(-1.4, 1.4);
    const v = (it.mv === 'hop' ? 1.5 : 1.1) * (scared ? 2 : 1), m = H - it.s - .4; it.x += Math.cos(it.a) * v * dt; it.z += Math.sin(it.a) * v * dt;
    if (Math.abs(it.x) > m || Math.abs(it.z) > m) { it.x = clamp(it.x, -m, m); it.z = clamp(it.z, -m, m); it.a = Math.atan2(-it.z, -it.x) + rnd(-1, 1); }
    let df = (PI / 2 - it.a - it.rot) % (2 * PI); if (df > PI) df -= 2 * PI; if (df < -PI) df += 2 * PI; it.rot += df * Math.min(1, dt * 8);
    const b = Math.abs(Math.sin(it.ph * (it.mv === 'hop' ? 4.5 : 8))); it.y = b * it.s * (it.mv === 'hop' ? 1 : .12); it.sq = it.mv === 'hop' ? Math.max(0, .25 - b) : 0;
  } else if (it.mv === 'bonus') { it.rot += dt * 2; it.y = .5 + Math.sin(it.ph * 3) * .2; }
}

/* ---------- Manger ---------- */
const MIAM = ['Miam !', 'Gloups !', 'Slurp !', 'Crounch !', 'Encore !', 'Délicieux !'];
function eaten(it) {
  it.gone = 1; it.st = 9; me.chew = 1; put(it);
  if (it.bonus) { me[it.bonus === 'piment' ? 'turbo' : 'magnet'] = 6; if (!G.demo) { snd.bonus(); toast(it.bonus === 'piment' ? 'Turbo piment !' : 'Super aspiration !'); } return; }
  G.eaten++; G.pts += 3 ** it.tier; G.combo++; G.ct = 1.1; crumb(Math.min(12, 3 + it.s * 3 | 0), it.s);
  if (!G.demo) { snd.eat(it.s, G.combo); if (it.s > 1.4) navigator.vibrate?.(15); if (G.combo % 5 === 0) pop('x' + G.combo + ' ' + MIAM[(G.combo / 5 - 1) % 6 | 0]); }
  let k = 0; while (k < 5 && G.pts >= G.th[k]) k++;
  if (k > G.tier) { G.tier = k; me.pulse = 1; if (!G.demo && G.eaten < G.total) { snd.grow(); toast(k === 5 ? 'Taille maxi !' : 'Tu grossis !'); navigator.vibrate?.(40); } }
  const lo = k ? G.th[k - 1] : 0, hi = k < 5 ? G.th[k] : G.th[4] / .62, f = clamp((G.pts - lo) / (hi - lo), 0, 1); me.R = G.R[k] + ((G.R[k + 1] ?? G.R[5]) - G.R[k]) * (k < 5 ? f : 0); G.f = k < 5 ? f : 1;
  const p = G.eaten / G.total; if (G.waves < 2 && p > [.28, .6][G.waves]) { items.forEach(i => { if (i.wave === G.waves) i.st = 4; }); if (!G.demo) toast(G.L.rain); G.waves++; }
  if (!G.demo) hud();
  if (G.eaten >= G.total) finish();
}
function step(it, dt) {
  if (it.st === 9 || it.st === 3) return;
  if (it.st === 4) { // tombe du ciel
    if ((it.delay -= dt) > 0) return;
    if (it.gone) { const a = rnd(PI * 2), r = me.R + rnd(7, 1); it.gone = 0; it.x = clamp(me.x + Math.cos(a) * r, -H + 1, H - 1); it.z = clamp(me.z + Math.sin(a) * r, -H + 1, H - 1); it.y = 22; it.vy = -4; it.st = 0; it.rot = rnd(6); }
  }
  const dx = me.x - it.x, dz = me.z - it.z;
  if (it.st === 1) { // avalé : suit la bouche, bascule et tombe
    it.ox *= Math.exp(-dt * 5); it.oz *= Math.exp(-dt * 5); it.x = me.x + it.ox; it.z = me.z + it.oz;
    it.vy -= (26 + it.h * 3) * dt; it.y += it.vy * dt; it.tilt = Math.min(it.tilt + dt * 3.2, .75);
    if (it.y < -it.h * .8 - me.R * .8) return eaten(it);
    return put(it);
  }
  let dirty = !!it.mv;
  if (it.mv) move(it, dt);
  if (!it.mv && it.y > 0) { // pile ou pluie
    let base = 0; if (it.col) for (const b of it.col) { if (b === it) break; if (b.st === 0) base += b.h; }
    if (it.y > base) { it.vy -= 30 * dt; it.y += it.vy * dt; if (it.y <= base) { it.y = base; it.sq = it.vy < -3 ? .35 : 0; it.vy = 0; } dirty = true; }
  }
  if (!it.mv && it.sq) { it.sq *= Math.exp(-dt * 9); if (it.sq < .01) it.sq = 0; dirty = true; }
  const d = Math.hypot(dx / WX, dz / WZ), fits = it.s <= me.R || it.bonus;
  if (d < me.R + it.s) {
    if (fits && d < me.R - it.s * .42 && it.y < it.s * 1.5 + .6) {
      if (!it.col || it.y < .1) { it.st = 1; it.ox = -dx; it.oz = -dz; it.vy = -1; it.tx = dx || .01; it.tz = dz; it.mv = 0; return; }
    } else if (!fits && d < me.R * .9) { // trop gros : il tremble
      it.tx = Math.sin(it.ph * 40); it.tz = Math.cos(it.ph * 33); it.ph += dt; it.tilt = .035; it.shaky = 1; dirty = true;
      if (!G.demo && G.t > G.tb) { G.tb = G.t + 3; pop('Trop gros !'); snd.no(); }
    } else if (it.shaky) { it.tilt = 0; it.shaky = 0; dirty = true; }
  } else if (it.shaky) { it.tilt = 0; it.shaky = 0; dirty = true; }
  if (me.magnet > 0 && fits && !it.bonus && d < me.R + 5 && it.y < 2) { const q = Math.hypot(dx, dz) || 1, v = 7 * dt; it.x += dx / q * v; it.z += dz / q * v; if (it.mv === 'loop' || it.mv === 'orbit') it.mv = 0, it.y = 0; dirty = true; }
  if (dirty) put(it);
}

/* ---------- Affichage ---------- */
let tt; function toast(s) { const e = $('toast'); e.textContent = s; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 1500); }
function pop(s) { const e = document.createElement('span'); e.textContent = s; const p = toScreen(me.x, me.R * .8, me.z - me.R); $('pops').append(e); const x = p.x - e.offsetWidth / 2; e.animate([{ transform: `translate(${x}px,${p.y}px) scale(.5)` }, { transform: `translate(${x}px,${p.y - 40}px) scale(1.15)`, offset: .25 }, { transform: `translate(${x}px,${p.y - 80}px)`, opacity: 0 }], 900).onfinish = () => e.remove(); }
function toScreen(x, y, z) { V.set(x, y, z).project(cam); return { x: (V.x + 1) / 2 * innerWidth, y: (1 - V.y) / 2 * innerHeight }; }
function hud() { const p = G.eaten / G.total; $('fill').style.transform = `scaleX(${p})`; $('pct').textContent = (p === 1 ? 100 : Math.min(99, Math.floor(p * 100))) + ' %'; $('tier').textContent = Math.min(6, G.tier + 1); $('grow').style.strokeDasharray = (G.f || 0) * 100 + ' 100'; }
const STAR = '<path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/>', stars = n => '<div class="st">' + [1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'y' : ''}">${STAR}</svg>`).join('') + '</div>';
const mmss = t => `${t / 60 | 0} min ${String(t % 60 | 0).padStart(2, '0')} s`;

/* ---------- Écrans ---------- */
let mode = 'home', sel = 0, paused = false;
const unlocked = n => n === 0 || save.stars[n - 1] > 0;
const lastLevel = () => { let n = 0; while (save.stars[n]) n++; return n; };
function home() {
  mode = 'home'; paused = false; $('panel').hidden = $('hud').hidden = $('arrow').hidden = $('hint').hidden = true; $('home').hidden = false; endStick();
  drawHome(); build(sel, true); requestAnimationFrame(() => document.querySelector('.lv[aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' }));
}
function drawHome() {
  const n = Math.max(7, lastLevel() + 1);
  $('levels').innerHTML = Array.from({ length: n }, (_, i) => `<button class="lv" id="lv${i}" data-i="${i}" ${unlocked(i) ? '' : 'disabled'} aria-pressed="${i === sel}"><b>${i + 1}</b>${i < 6 ? LEVELS[i].name : 'Grand mélange'}${unlocked(i) ? stars(save.stars[i] || 0) : ''}</button>`).join('');
  const t = totalStars();
  $('skins').innerHTML = SKINS.map((k, i) => t >= k.need ? `<button class="sk" id="sk${i}" data-i="${i}" aria-label="Bouche ${k.name}" aria-pressed="${i === save.skin}"><svg viewBox="0 0 40 40"><path d="M3 20Q12 5 20 11 28 5 37 20 28 35 20 35 12 35 3 20z" fill="${k.lip}"/><path d="M8 20Q20 13 32 20 26 29 20 29 14 29 8 20z" fill="${k.pit}"/><path d="M12 18.300Q20 14.500 28 18.300L26 21H14z" fill="${k.tooth}"/></svg></button>` : `<button class="sk" disabled aria-label="Bouche ${k.name}, à débloquer avec ${k.need} étoiles">${k.need}<br>★</button>`).join('');
  document.querySelectorAll('.snd').forEach(b => b.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 5V4L8 9z"/>${save.mute ? '<path d="M15 9l6 6m0-6l-6 6" stroke="#4a0616" stroke-width="2.500"/>' : '<path d="M16 8q3 4 0 8M18.500 5.500q5 6.500 0 13" fill="none" stroke="#4a0616" stroke-width="2"/>'}</svg>`);
}
function start(n) {
  mode = 'play'; sel = n; paused = false; $('home').hidden = $('panel').hidden = true; $('hud').hidden = false; $('hint').hidden = !!save.seen;
  build(n); G.f = 0; hud(); $('lname').textContent = (n + 1) + '. ' + G.L.name; endStick();
}
function finish() {
  G.on = false; if (G.demo) return setTimeout(() => mode === 'home' && build(sel, true), 1200);
  const par = (PAR[G.n] || 110), t = G.t, n = t < par ? 3 : t < par * 1.6 ? 2 : 1, first = !save.best[G.n] || t < save.best[G.n], g = G;
  save.stars[G.n] = Math.max(save.stars[G.n] || 0, n); if (first) save.best[G.n] = Math.floor(t); store(); snd.win(); me.pulse = 1; crumb(60, 3);
  setTimeout(() => { if (G !== g || mode !== 'play') return; mode = 'win'; panel('Tout mangé !', stars(n), `${G.total} bouchées en ${mmss(t)}.` + (n < 3 ? ` Moins de ${mmss(n === 2 ? par : par * 1.6)} pour une étoile de plus.` : first ? ' Ton meilleur temps !' : ''), 'Niveau suivant', () => start(G.n + 1), 'Rejouer'); }, 1300);
}
let p1; function panel(t, s, x, b, f, c) { $('ptitle').textContent = t; $('stars').innerHTML = s; $('ptext').textContent = x; $('p1').textContent = b; p1 = f; $('p2').textContent = c; $('panel').hidden = false; $('arrow').hidden = true; endStick(); }
const pause = () => { if (mode !== 'play' || paused || !G.on) return; paused = true; panel('Pause', '', `${G.L.name} : ${G.eaten} bouchées sur ${G.total}.`, 'Reprendre', () => { paused = false; $('panel').hidden = true; }, 'Recommencer'); };
$('pause').onclick = pause; $('play').onclick = () => start(sel); $('p1').onclick = () => p1(); $('p2').onclick = () => start(G.n); $('p3').onclick = () => { sel = mode === 'win' ? G.n + 1 : G.n; home(); };
$('levels').onclick = e => { const b = e.target.closest('.lv'); if (b && !b.disabled) { sel = +b.dataset.i; const x = $('levels').scrollLeft; drawHome(); $('levels').scrollLeft = x; build(sel, true); } };
$('skins').onclick = e => { const b = e.target.closest('.sk'); if (b && !b.disabled) { setSkin(+b.dataset.i); me.pulse = 1; store(); drawHome(); } };
document.querySelectorAll('.snd').forEach(b => b.onclick = () => { save.mute = !save.mute; store(); wake(); drawHome(); snd.bonus(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- Commandes : doigt, souris, clavier ---------- */
const stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, keys = {}, RAY = 52;
function endStick() { stick.id = null; stick.dx = stick.dy = 0; $('stick').hidden = true; }
canvas.addEventListener('pointerdown', e => { wake(); if (mode !== 'play' || paused || stick.id !== null) return; stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.dx = stick.dy = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} $('stick').hidden = false; drawStick(); });
canvas.addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; let x = e.clientX - stick.x, y = e.clientY - stick.y; const d = Math.hypot(x, y); if (d > RAY) { stick.x += x * (1 - RAY / d); stick.y += y * (1 - RAY / d); x *= RAY / d; y *= RAY / d; } stick.dx = x / RAY; stick.dy = y / RAY; drawStick(); if (!save.seen && d > 20) { save.seen = true; store(); $('hint').hidden = true; } });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { if (e.pointerId === stick.id) endStick(); });
for (const t of ['touchstart', 'touchmove']) canvas.addEventListener(t, e => e.preventDefault(), { passive: false });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerup', wake, true); // iOS n'autorise le son qu'au relâchement
function drawStick() { $('stick').style.transform = `translate(${stick.x}px,${stick.y}px)`; $('stick').firstElementChild.style.transform = `translate(${stick.dx * RAY}px,${stick.dy * RAY}px)`; }
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
addEventListener('keydown', e => { if (e.code === 'Escape') paused ? p1() : pause(); if (KEY[e.code] && mode === 'play') { keys[KEY[e.code]] = 1; save.seen = true; $('hint').hidden = true; e.preventDefault(); } });
addEventListener('keyup', e => { delete keys[KEY[e.code]]; });
addEventListener('blur', () => { for (const k in keys) delete keys[k]; });

function nearest(onlyFree) { let b, bd = 1e9; for (const i of items) if (i.st === 0 && !i.gone && !i.bonus && i.s <= me.R && i.y < 3) { const d = Math.hypot(i.x - me.x, i.z - me.z) - (onlyFree ? 0 : i.tier * 1.5); if (d < bd) { bd = d; b = i; } } return b; }
let auto = false;
function input() {
  if (G.demo || auto) { const t = nearest(); if (!t) return [0, 0]; const x = t.x - me.x, z = t.z - me.z, d = Math.hypot(x, z) || 1, v = G.demo ? .6 : 1; return [x / d * v, z / d * v]; }
  let x = stick.dx + (keys.r ? 1 : 0) - (keys.l ? 1 : 0), y = stick.dy + (keys.d ? 1 : 0) - (keys.u ? 1 : 0); const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } if (d < .12) x = y = 0; return [x, y];
}

/* ---------- Boucle ---------- */
let W = 0, Hh = 0, dpr = Math.min(devicePixelRatio || 1, 2), slow = 0, last = 0, camR = 1;
function size() { if (W === innerWidth && Hh === innerHeight) return; W = innerWidth; Hh = innerHeight; gl.setPixelRatio(dpr); gl.setSize(W, Hh, false); cam.aspect = W / Hh; cam.updateProjectionMatrix(); }
function sim(dt) {
  G.t += dt; if ((G.ct -= dt) < 0) G.combo = 0;
  me.turbo = Math.max(0, me.turbo - dt); me.magnet = Math.max(0, me.magnet - dt);
  const [ix, iz] = G.on ? input() : [0, 0], v = (5.6 + me.R * 1.5) * (me.turbo > 0 ? 1.6 : 1), e = 1 - Math.exp(-dt * 11);
  me.vx += (ix * v - me.vx) * e; me.vz += (iz * v - me.vz) * e; const m = H - .4;
  me.x = clamp(me.x + me.vx * dt, -m, m); me.z = clamp(me.z + me.vz * dt, -m, m);
  for (const it of items) step(it, dt);
}
function frame(now) {
  requestAnimationFrame(frame); size();
  const raw = (now - last) / 1000; last = now; const dt = clamp(raw, .001, .05), t = now / 1000;
  if (!paused && mode !== 'win') { sim(dt); if (raw > .028 && raw < .2) { if (++slow > 90 && dpr > 1) { dpr = Math.max(1, dpr - .35); W = 0; slow = 0; } } else slow = Math.max(0, slow - 1); }
  // bouche : grossit avec un rebond, mâche quand elle avale
  me.shown += (me.R - me.shown) * (1 - Math.exp(-dt * 6)); me.chew = Math.max(0, me.chew - dt * 4.5); me.pulse = Math.max(0, me.pulse - dt * 1.4);
  const boing = 1 + (calm ? 0 : Math.sin(me.pulse * PI * 4) * me.pulse * .16), R = me.shown * boing, open = 1 - Math.sin(me.chew * PI) * .16 + Math.sin(t * 2.2) * .02;
  mouth.position.set(me.x, .02, me.z); jaw.scale.set(R * WX * (2 - open), R, R * WZ * open); hole.value.set(me.x, me.z, R * WX * (2 - open), R * WZ * open);
  tongue.position.set(Math.sin(t * 1.7) * .06, -.62 + Math.sin(t * 2.3) * .04, .42); tongue.scale.set(.56, .26, .62); tongue.rotation.x = .28 + Math.sin(t * 2.3) * .08;
  lipM.emissive.set(me.turbo > 0 ? '#ff5a00' : me.magnet > 0 ? '#3355ff' : '#000'); lipM.emissiveIntensity = .35 + Math.sin(t * 14) * .2;
  // caméra
  camR += (me.R - camR) * (1 - Math.exp(-dt * 2)); const tall = cam.aspect < 1, D = (12.5 + camR * 6.2) * (tall ? 1.3 : 1), A = 1.02, off = mode === 'home' ? (tall ? .04 : .06) * D : 0;
  const sh = calm ? 0 : me.pulse * .12 * camR; cam.position.set(me.x + Math.sin(t * 50) * sh, Math.sin(A) * D, me.z + Math.cos(A) * D + off); cam.lookAt(me.x + Math.sin(t * 50) * sh, 0, me.z + off);
  const e = D * .62; sun.target.position.set(me.x, 0, me.z - 1); sun.position.set(me.x - 14, 34, me.z + 9); const sc = sun.shadow.camera; if (Math.abs(sc.right - e) > .3) { sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 1; sc.far = 90; sc.updateProjectionMatrix(); }
  // miettes
  crumbs.forEach((c, i) => { if (c.t > 0) { c.t -= dt; c.b -= 24 * dt; c.x += c.a * dt; c.y += c.b * dt; c.z += c.c * dt; } const s = c.t > 0 ? c.s : 0; crumbM.setMatrixAt(i, M4.makeRotationY(c.t * 9 || 0).scale(V.set(s, s, s)).setPosition(c.x || 0, c.y || 0, c.z || 0)); }); crumbM.instanceMatrix.needsUpdate = true;
  // flèche vers la prochaine bouchée quand rien n'est visible
  const ar = $('arrow'); let show = false;
  if (mode === 'play' && !paused && G.on) { const n = nearest(1); if (n) { const p = toScreen(n.x, 0, n.z); if (p.x < 0 || p.x > W || p.y < 70 || p.y > Hh) { const a = Math.atan2(p.y - Hh / 2, p.x - W / 2), k = Math.min((W / 2 - 40) / Math.abs(Math.cos(a) || .001), (Hh / 2 - 100) / Math.abs(Math.sin(a) || .001)); ar.style.transform = `translate(${W / 2 + Math.cos(a) * k}px,${Hh / 2 + Math.sin(a) * k}px) rotate(${a}rad)`; show = true; } } }
  if (ar.hidden === show) ar.hidden = !show;
  V.set(me.x, 0, me.z).project(cam); const px = gl.getPixelRatio(); peek.value.set((V.x + 1) / 2 * W * px, (V.y + 1) / 2 * Hh * px, me.R * 1.7 / (D * Math.tan(cam.fov * PI / 360)) * Hh / 2 * px, V.z / 2 + .5); peekR.value = me.R;
  gl.render(scene, cam);
}
if (save.skin >= SKINS.length || totalStars() < SKINS[save.skin].need) save.skin = 0;
setSkin(save.skin); sel = lastLevel(); home(); requestAnimationFrame(frame);
// Pour les essais automatiques
window.gloups = { start, sim, me, get G() { return G; }, get items() { return items; }, set auto(v) { auto = v; }, save, home };

/* ---------- Hors connexion ---------- */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {}
}
