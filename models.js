// Tous les objets du jeu, construits en volumes simples et fusionnés (une géométrie par objet).
// Chaque modèle est normalisé : posé sur y = 0, demi-largeur = 1.
const MODELS = {};
{
  const T3 = THREE, PI = Math.PI;
  const part = (g, c, x = 0, y = 0, z = 0, o = {}) => ({ g, c, x, y, z, ...o });
  // o : rx, ry, rz (rotation), sx, sy, sz (échelle)
  const box = (w, h, d, c, x, y, z, o) => part(new T3.BoxGeometry(w, h, d), c, x, y, z, o);
  const cyl = (a, b, h, c, x, y, z, o = {}) => part(new T3.CylinderGeometry(a, b, h, o.n || 20), c, x, y, z, o);
  const cone = (r, h, c, x, y, z, o = {}) => part(new T3.ConeGeometry(r, h, o.n || 18), c, x, y, z, o);
  const ball = (r, c, x, y, z, o = {}) => part(new T3.SphereGeometry(r, o.n || 16, o.m || 11), c, x, y, z, o);
  const dome = (r, c, x, y, z, o = {}) => part(new T3.SphereGeometry(r, 18, 8, 0, PI * 2, 0, PI / 2), c, x, y, z, o);
  const ring = (r, t, c, x, y, z, o = {}) => part(new T3.TorusGeometry(r, t, o.m || 10, o.n || 24, o.arc || PI * 2), c, x, y, z, o);
  const rock = (r, c, x, y, z, o) => part(new T3.IcosahedronGeometry(r, 1), c, x, y, z, o);
  // Boîte à coins arrondis
  const rbox = (w, h, d, r, c, x, y, z, o) => {
    const s = new T3.Shape(), a = w / 2 - r, b = h / 2 - r, k = r * .6, e = r - k;
    s.absarc(a, b, e, 0, PI / 2); s.absarc(-a, b, e, PI / 2, PI); s.absarc(-a, -b, e, PI, PI * 1.5); s.absarc(a, -b, e, PI * 1.5, PI * 2);
    const g = new T3.ExtrudeGeometry(s, { depth: d - 2 * k, bevelThickness: k, bevelSize: k, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, -(d - 2 * k) / 2);
    return part(g, c, x, y, z, o);
  };
  // Forme plate extrudée à partir de points [x, y]
  const plate = (pts, d, c, x, y, z, o) => {
    const s = new T3.Shape(pts.map(p => new T3.Vector2(p[0], p[1])));
    const g = new T3.ExtrudeGeometry(s, { depth: d, bevelThickness: .05, bevelSize: .05, bevelSegments: 2 });
    g.translate(0, 0, -d / 2);
    return part(g, c, x, y, z, o);
  };
  // Ruban ondulé autour d'un cylindre (canettes)
  const ribbon = (r, y, amp, w, f, c) => {
    const p = [], n = 48, q = (i, t) => { const a = i / n * PI * 2; return [Math.cos(a) * r, y + Math.sin(a * f) * amp + t * w * (.75 + .35 * Math.cos(a * f)), Math.sin(a) * r]; };
    for (let i = 0; i < n; i++) p.push(...q(i, -1), ...q(i, 1), ...q(i + 1, -1), ...q(i, 1), ...q(i + 1, 1), ...q(i + 1, -1));
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
    return part(g, c);
  };
  const star = (n, a, b) => Array.from({ length: n * 2 }, (_, i) => { const t = i * PI / n + PI / 2, r = i % 2 ? b : a; return [Math.cos(t) * r, Math.sin(t) * r]; });
  const around = (n, f, t0 = 0) => Array.from({ length: n }, (_, i) => f(t0 + i / n * PI * 2, i)).flat();
  // Fenêtres sur les 4 faces d'un immeuble
  const windows = (w, d, y0, y1, nx, ny, c, lit) => {
    const out = [], dy = (y1 - y0) / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const u = (i + .5) / nx - .5, y = y0 + (j + .5) * dy, cw = w / nx * .55, cd = d / nx * .55;
      const k = s => (i * 7 + j * 5 + s * 3) % 4 === 0 ? lit : c;
      out.push(box(cw, dy * .58, .05, k(0), u * w * .92, y, d / 2), box(cw, dy * .58, .05, k(1), u * w * .92, y, -d / 2),
        box(.05, dy * .58, cd, k(2), w / 2, y, u * d * .92), box(.05, dy * .58, cd, k(3), -w / 2, y, u * d * .92));
    }
    return out;
  };
  const wheels = (x, z, r, c = '#22232b') => [[x, z], [x, -z], [-x, z], [-x, -z]].flatMap(([a, b]) => [
    cyl(r, r, .22, c, a, r, b, { rx: PI / 2 }), cyl(r * .5, r * .5, .25, '#e8e8ee', a, r, b, { rx: PI / 2 })]);

  function bake(parts) {
    const P = [], N = [], C = [], col = new T3.Color(), m = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler(), v = new T3.Vector3(), s = new T3.Vector3();
    for (const p of parts) {
      const g = p.g.index ? p.g.toNonIndexed() : p.g;
      m.compose(v.set(p.x || 0, p.y || 0, p.z || 0), q.setFromEuler(e.set(p.rx || 0, p.ry || 0, p.rz || 0)), s.set(p.sx || 1, p.sy || 1, p.sz || 1));
      g.applyMatrix4(m); col.set(p.c);
      const a = g.attributes.position.array, b = g.attributes.normal.array;
      for (let i = 0; i < a.length; i++) { P.push(a[i]); N.push(b[i]); }
      for (let i = 0; i < a.length; i += 3) C.push(col.r, col.g, col.b);
    }
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new T3.Float32BufferAttribute(C, 3));
    g.computeBoundingBox();
    const b = g.boundingBox, k = 2 / Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
    g.translate(-(b.max.x + b.min.x) / 2, -b.min.y, -(b.max.z + b.min.z) / 2); g.scale(k, k, k);
    g.userData.h = (b.max.y - b.min.y) * k;
    return g;
  }

  const RICE = '#fffaf0', NORI = '#17352c', SALMON = '#ff7a45', LEAF = '#3fae4a', WOOD = '#a5673f', DARK = '#23202b', RED = '#e3132f';
  const eyes = (x, y, z, r = .09) => [ball(r, '#fff', -x, y, z), ball(r, '#fff', x, y, z), ball(r * .6, '#111', -x, y, z + r * .6), ball(r * .6, '#111', x, y, z + r * .6)];
  const nigiri = (x = 0, y = 0, z = 0, c = SALMON, s = 1) => [
    rbox(1.7 * s, .6 * s, .85 * s, .25 * s, RICE, x, y + .3 * s, z), rbox(2 * s, .3 * s, .95 * s, .14 * s, c, x, y + .7 * s, z),
    ...[-.55, -.1, .35].map(i => box(.1 * s, .04 * s, .9 * s, '#ffd2ba', x + i * s, y + .86 * s, z, { ry: .5 }))];
  const maki = (x = 0, y = 0, z = 0, c = SALMON, s = 1) => [
    cyl(s, s, 1.1 * s, NORI, x, y + .55 * s, z), cyl(.86 * s, .86 * s, 1.14 * s, RICE, x, y + .57 * s, z),
    cyl(.4 * s, .4 * s, 1.18 * s, c, x, y + .59 * s, z, { n: 12 }), ball(.16 * s, LEAF, x + .22 * s, y + 1.16 * s, z + .1 * s)];
  const treeTop = (c, d) => [cyl(.2, .28, 1.3, WOOD, 0, .65, 0), ball(.85, c, 0, 1.9, 0), ball(.62, d, .55, 1.6, .2), ball(.6, c, -.55, 1.65, .1), ball(.55, d, 0, 1.6, .55), ball(.5, c, .1, 2.45, 0)];
  const car = (c, taxi) => [rbox(3.2, .7, 1.5, .2, c, 0, .7, 0), rbox(1.7, .65, 1.3, .2, taxi ? c : '#fff', -.15, 1.25, 0), box(1.5, .38, 1.34, '#2f4858', -.15, 1.27, 0), box(.05, .4, 1.1, '#2f4858', .71, 1.25, 0),
    ...wheels(1, .72, .34), ball(.13, '#fff3b0', 1.58, .75, .5), ball(.13, '#fff3b0', 1.58, .75, -.5), box(.06, .16, .3, '#ff2b2b', -1.6, .8, .5), box(.06, .16, .3, '#ff2b2b', -1.6, .8, -.5),
    ...(taxi ? [rbox(.5, .22, .7, .08, '#fff', -.15, 1.68, 0), box(3.22, .12, 1.52, DARK, 0, .75, 0)] : [])];
  const person = (shirt, hair, skin) => [cyl(.16, .16, .6, '#2b3a67', -.2, .3, 0, { n: 10 }), cyl(.16, .16, .6, '#2b3a67', .2, .3, 0, { n: 10 }), cyl(.3, .42, .85, shirt, 0, 1, 0), ball(.36, skin, 0, 1.75, 0), dome(.4, hair, 0, 1.8, -.03),
    cyl(.1, .1, .7, shirt, -.48, 1.05, 0, { rz: -.35, n: 8 }), cyl(.1, .1, .7, shirt, .48, 1.05, 0, { rz: .35, n: 8 }), ball(.05, '#111', -.13, 1.74, .33), ball(.05, '#111', .13, 1.74, .33)];
  const planet = (c, d) => [ball(1, c, 0, 1, 0, { n: 26, m: 18 }), ...[[.3, 1.5, .75], [-.55, 1.2, .7], [.6, .8, .6], [-.2, .5, .8], [0, 1.9, .1], [-.7, 1.5, -.3], [.75, 1.4, -.2]].map(([x, y, z], i) => ball(.2 + i % 3 * .07, d, x, y, z))];
  const tower = (w, h, c, g, nx, ny, lit) => [box(w, h, w, c, 0, h / 2, 0), ...windows(w, w, .7, h - .2, nx, ny, g, lit), box(w * 1.06, .18, w * 1.06, '#fff', 0, h, 0), box(w * .3, .75, .1, '#3a2030', 0, .38, w / 2)];

  const defs = {
    // Sushi
    maki: () => maki(), makiThon: () => maki(0, 0, 0, '#d91e4a'), nigiri: () => nigiri(),
    crevette: () => [rbox(1.7, .6, .85, .25, RICE, 0, .3, 0), ...[0, 1, 2, 3].map(i => ball(.42, i % 2 ? '#fff0e6' : '#ff8f5c', -.65 + i * .4, .72, 0, { sy: .5, sx: .8 })), plate([[0, 0], [.5, .4], [.35, 0], [.5, -.4]], .1, '#ff5a2b', .85, .75, 0, { rx: PI / 2 })],
    onigiri: () => [plate([[-.8, -.6], [.8, -.6], [.95, -.35], [.2, .85], [-.2, .85], [-.95, -.35]], .6, RICE, 0, .65, 0), box(.75, .75, .76, NORI, 0, .32, 0), ...eyes(.3, .85, .36, .08)],
    temaki: () => [cone(.75, 1.7, NORI, 0, .85, 0, { rx: PI }), ball(.68, RICE, 0, 1.7, 0, { sy: .5 }), ball(.22, SALMON, .2, 2, 0), ball(.22, '#d91e4a', -.2, 2, .1), ball(.2, LEAF, 0, 2, -.25), cone(.12, .8, '#7ed957', -.1, 2.3, -.1, { rz: .3 })],
    wasabi: () => [ball(.7, '#9ccc3c', 0, .25, 0, { sy: .6 }), ball(.42, '#b5dd55', .1, .6, 0, { sy: .7 }), cone(.18, .4, '#9ccc3c', .15, 1, 0)],
    soja: () => [cyl(.5, .62, 1.3, '#3a1410', 0, .65, 0), cyl(.51, .58, .55, '#fff', 0, .62, 0), cyl(.22, .5, .35, '#3a1410', 0, 1.45, 0), cyl(.3, .3, .35, RED, 0, 1.75, 0), ball(.16, RED, .3, 1.8, 0)],
    ramen: () => [cyl(1.15, .55, .85, RED, 0, .45, 0, { n: 28 }), cyl(1.18, 1.18, .1, '#fff', 0, .88, 0, { n: 28 }), cyl(1.04, 1.04, .1, '#f4b95a', 0, .92, 0), ...around(7, a => ring(.24, .06, '#ffe9a8', Math.cos(a) * .55, 1, Math.sin(a) * .55, { rx: PI / 2, n: 12, m: 6 })), ball(.3, '#fff', .35, 1, .2, { sy: .6 }), ball(.16, '#ffb01f', .35, 1.14, .2), box(.5, .7, .06, NORI, -.5, 1.2, -.5), cyl(.05, .04, 2.4, WOOD, .3, 1.3, -.4, { rz: 1.1, n: 8 }), cyl(.05, .04, 2.4, WOOD, .3, 1.35, -.2, { rz: 1.1, n: 8 })],
    theiere: () => [ball(.9, '#2a7f86', 0, .8, 0, { sy: .85 }), cyl(.4, .4, .12, '#1f6268', 0, 1.52, 0), ball(.14, '#ffce3a', 0, 1.68, 0), cyl(.1, .2, .9, '#2a7f86', 1, 1.05, 0, { rz: -.8, n: 10 }), ring(.6, .07, WOOD, 0, 1.5, 0, { arc: PI }), cyl(.5, .55, .12, '#1f6268', 0, .06, 0)],
    chat: () => [ball(1, '#fff', 0, .95, 0, { sy: 1.05 }), ball(.82, '#fff', 0, 2.25, .1), cone(.3, .5, '#fff', -.5, 2.95, .1, { rz: .3 }), cone(.3, .5, '#fff', .5, 2.95, .1, { rz: -.3 }), cone(.16, .3, '#ff8fa8', -.5, 2.95, .25, { rz: .3 }), cone(.16, .3, '#ff8fa8', .5, 2.95, .25, { rz: -.3 }), ring(.7, .1, RED, 0, 1.62, .06, { rx: PI / 2 }), ball(.18, '#ffce3a', 0, 1.5, .75),
      ball(.1, '#111', -.3, 2.35, .85), ball(.1, '#111', .3, 2.35, .85), ball(.08, '#ff5a78', 0, 2.18, .93), cyl(.22, .24, 1.1, '#fff', .95, 2.3, .2, { n: 12 }), ball(.28, '#fff', .95, 2.9, .25), rbox(.7, 1, .2, .1, '#ffce3a', -.2, .95, .98), ball(.28, '#fff', -.4, .2, .8), ball(.28, '#fff', .4, .2, .8)],
    lanterne: () => [ball(.9, RED, 0, 1.3, 0, { sy: 1.1 }), ...[-.5, -.17, .17, .5].map(y => ring(Math.sqrt(.82 - y * y) + .02, .03, '#a50d22', 0, 1.3 + y * 1.1, 0, { rx: PI / 2, m: 6 })), cyl(.45, .45, .2, DARK, 0, 2.28, 0), cyl(.45, .45, .2, DARK, 0, .32, 0), cyl(.06, .16, .4, '#ffce3a', 0, .1, 0)],
    torii: () => [cyl(.2, .24, 3, RED, -1.3, 1.5, 0), cyl(.2, .24, 3, RED, 1.3, 1.5, 0), box(3.2, .22, .3, RED, 0, 2.2, 0), box(4, .28, .5, RED, 0, 3.05, 0), box(4.4, .2, .66, DARK, 0, 3.3, 0), box(.4, .6, .2, '#ffce3a', 0, 2.62, 0), cyl(.32, .34, .35, DARK, -1.3, .17, 0), cyl(.32, .34, .35, DARK, 1.3, .17, 0)],
    bateauSushi: () => [plate([[-2.6, .5], [2.8, .7], [2, -.45], [-2.1, -.45]], 1.6, WOOD, 0, .5, 0), box(4.4, .1, 1.5, '#d79a63', 0, 1.02, 0), ...nigiri(-1.3, 1.05, -.35, SALMON, .45), ...nigiri(-1.3, 1.05, .35, '#d91e4a', .45), ...maki(-.1, 1.05, -.35, SALMON, .33), ...maki(-.1, 1.05, .38, '#ffce3a', .33), ...maki(.65, 1.05, 0, '#d91e4a', .33), cyl(.07, .07, 2.6, WOOD, 1.3, 2.2, 0, { n: 8 }), plate([[0, 0], [-1.5, .2], [-1.4, 1.5], [0, 1.7]], .06, '#fff', 1.25, 1.75, 0), ball(.32, RED, .55, 2.6, 0, { sz: .3 })],

    // Snack
    cola: () => [cyl(.7, .7, 1.75, RED, 0, 1.05, 0, { n: 28 }), cyl(.56, .7, .16, '#d6d9e0', 0, 2, 0, { n: 28 }), cyl(.7, .56, .16, '#d6d9e0', 0, .1, 0, { n: 28 }), cyl(.5, .5, .05, '#aeb3bf', 0, 2.09, 0), ring(.15, .04, '#eef', .1, 2.13, 0, { rx: PI / 2, n: 12 }), ribbon(.712, 1.05, .28, .17, 2, '#fff')],
    orangeade: () => [cyl(.7, .7, 1.75, '#ff8a00', 0, 1.05, 0, { n: 28 }), cyl(.56, .7, .16, '#d6d9e0', 0, 2, 0, { n: 28 }), cyl(.7, .56, .16, '#d6d9e0', 0, .1, 0, { n: 28 }), cyl(.5, .5, .05, '#aeb3bf', 0, 2.09, 0), ribbon(.712, 1.05, .1, .24, 3, '#ffe14d')],
    donut: () => [ring(.68, .36, '#e2a05a', 0, .36, 0, { rx: PI / 2 }), ring(.68, .34, '#ff6fae', 0, .46, 0, { rx: PI / 2 }), ...around(14, (a, i) => box(.18, .06, .06, ['#fff', '#ffe14d', '#4dd2ff', '#8a4dff'][i % 4], Math.cos(a) * (.55 + i % 3 * .13), .8, Math.sin(a) * (.55 + i % 3 * .13), { ry: a * 3 }))],
    frites: () => [plate([[-.6, 0], [.6, 0], [.75, 1.2], [-.75, 1.2]], .55, RED, 0, 0, 0), ball(.26, '#fff', 0, .6, .3, { sz: .3 }), ...Array.from({ length: 13 }, (_, i) => box(.15, 1.2, .15, i % 2 ? '#ffd23f' : '#ffbf1f', -.55 + i % 7 * .18, 1.2 + (i * 37 % 10) / 20, i < 7 ? -.13 : .13, { rz: (i % 5 - 2) * .06 }))],
    burger: () => [cyl(.98, .88, .35, '#d98a3d', 0, .2, 0, { n: 24 }), cyl(1.05, 1.05, .25, '#6b3418', 0, .5, 0, { n: 24 }), box(1.75, .07, 1.75, '#ffc928', 0, .67, 0, { ry: .5 }), cyl(1.02, 1.02, .14, RED, 0, .77, 0), ...around(10, a => ball(.28, '#6cc644', Math.cos(a) * .88, .9, Math.sin(a) * .88, { sy: .35 })), dome(1.02, '#e59a48', 0, .95, 0, { sy: .8 }), ...around(8, (a, i) => ball(.07, '#fff3d6', Math.cos(a) * (.3 + i % 2 * .32), 1.68 - i % 2 * .16, Math.sin(a) * (.3 + i % 2 * .32), { n: 6, m: 5 }))],
    pizza: () => [plate([[0, -1.1], [.85, .8], [-.85, .8]], .14, '#ffc94d', 0, .16, 0, { rx: -PI / 2 }), cyl(.17, .17, 1.8, '#c97a35', 0, .22, -.88, { rz: PI / 2 }), ...[[0, .2], [.35, -.4], [-.38, -.35]].map(([x, z]) => cyl(.2, .2, .1, '#c9202b', x, .3, z, { n: 14 })), ball(.1, LEAF, .1, .32, -.15), ball(.1, LEAF, -.05, .32, .6)],
    cupcake: () => [cyl(.75, .52, .75, '#39b8c9', 0, .38, 0, { n: 14 }), ball(.8, '#fff0f6', 0, .9, 0, { sy: .5 }), ball(.58, '#ffc2dc', 0, 1.2, 0, { sy: .55 }), ball(.35, '#fff0f6', 0, 1.48, 0, { sy: .7 }), ball(.18, RED, 0, 1.8, 0)],
    glace: () => [cone(.52, 1.4, '#d9984f', 0, .7, 0, { rx: PI }), ball(.58, '#ffb3d1', 0, 1.6, 0), ball(.5, '#a8f0d2', 0, 2.25, 0), ball(.4, '#fff6d6', 0, 2.8, 0), ball(.15, RED, 0, 3.2, 0)],
    hotdog: () => [rbox(2, .5, .5, .24, '#e0a052', 0, .35, .32), rbox(2, .5, .5, .24, '#e0a052', 0, .35, -.32), part(new T3.CapsuleGeometry(.27, 1.8, 4, 12), '#c4412b', 0, .58, 0, { rz: PI / 2 }), ...[0, 1, 2, 3, 4, 5].map(i => box(.36, .06, .09, '#ffd22e', -.75 + i * .3, .86, 0, { ry: i % 2 ? .7 : -.7 }))],
    popcorn: () => [cyl(.85, .6, 1.5, '#fff', 0, .75, 0, { n: 16 }), ...around(8, a => box(.2, 1.5, .05, RED, Math.cos(a) * .73, .75, Math.sin(a) * .73, { ry: PI / 2 - a })), ...around(9, (a, i) => ball(.28, i % 2 ? '#fff6cf' : '#ffe68a', Math.cos(a) * .58, 1.6, Math.sin(a) * .58, { n: 8, m: 6 })), ball(.4, '#fff6cf', 0, 1.8, 0, { n: 8, m: 6 }), ball(.28, '#ffe68a', .25, 2, .1, { n: 8, m: 6 })],
    bouteille: () => [cyl(.62, .62, 1.5, '#4a1410', 0, .8, 0, { n: 24 }), cyl(.65, .65, .65, RED, 0, .85, 0, { n: 24 }), ribbon(.662, .85, .1, .1, 2, '#fff'), cyl(.24, .62, .8, '#4a1410', 0, 1.95, 0, { n: 24 }), cyl(.24, .24, .4, '#4a1410', 0, 2.5, 0), cyl(.29, .29, .24, RED, 0, 2.75, 0)],
    gateau: () => [cyl(1.3, 1.3, .1, '#dfe6ee', 0, .05, 0, { n: 28 }), cyl(1.1, 1.1, .8, '#ff9cc4', 0, .5, 0, { n: 28 }), ...around(12, a => ball(.18, '#fff', Math.cos(a) * 1.05, .92, Math.sin(a) * 1.05, { n: 8, m: 6 })), cyl(.75, .75, .7, '#fff3e0', 0, 1.25, 0, { n: 24 }), ...around(8, a => ball(.14, RED, Math.cos(a) * .6, 1.66, Math.sin(a) * .6, { n: 8, m: 6 })), ...around(4, (a, i) => [cyl(.05, .05, .5, ['#4dd2ff', '#ffe14d'][i % 2], Math.cos(a) * .28, 1.85, Math.sin(a) * .28, { n: 8 }), ball(.08, '#ffb01f', Math.cos(a) * .28, 2.17, Math.sin(a) * .28, { sy: 1.5, n: 8, m: 6 })])],
    distributeur: () => [rbox(1.7, 3.2, 1.4, .14, RED, 0, 1.6, 0), box(1.05, 2, .06, '#bfeaff', -.2, 1.85, .7), ...[0, 1, 2].flatMap(j => [0, 1, 2].map(i => cyl(.12, .12, .4, [RED, '#ff8a00', '#2fae5b'][(i + j) % 3], -.52 + i * .32, 1.25 + j * .62, .76, { n: 10 }))), box(1.05, .35, .06, DARK, -.2, .45, .7), box(.26, .6, .06, DARK, .58, 1.9, .7), ball(.09, '#ffe14d', .58, 1.4, .72)],
    foodtruck: () => [rbox(3.4, 1.9, 1.7, .15, '#ffce3a', -.25, 1.45, 0), rbox(1.1, 1.3, 1.6, .15, RED, 1.75, 1.1, 0), box(.06, .6, 1.3, '#2f4858', 2.3, 1.35, 0), box(1.9, .8, .06, '#5b2a1a', -.4, 1.7, .86), ...[0, 1, 2, 3, 4].map(i => box(.4, .06, .7, i % 2 ? '#fff' : RED, -1.2 + i * .4, 2.2, 1.1, { rx: .4 })), ...wheels(1.4, .8, .38), ring(.5, .2, '#ff6fae', -.4, 2.85, 0, {}), box(2, .1, .3, '#fff', -.4, 1.25, .95)],

    // Parc
    fleur: () => [cyl(.07, .07, 1.1, LEAF, 0, .55, 0, { n: 8 }), ...around(6, a => ball(.3, '#ff5fa2', Math.cos(a) * .4, 1.15, Math.sin(a) * .4, { sy: .5, n: 10, m: 7 })), ball(.25, '#ffd23f', 0, 1.22, 0), ball(.25, LEAF, .25, .3, 0, { sy: .3 })],
    tulipe: () => [cyl(.07, .07, 1.1, LEAF, 0, .55, 0, { n: 8 }), ball(.42, '#ffce3a', 0, 1.3, 0, { sy: 1.2 }), ...around(3, a => cone(.24, .5, '#ffb01f', Math.cos(a) * .22, 1.72, Math.sin(a) * .22)), ball(.35, LEAF, .3, .35, 0, { sy: .3 }), ball(.35, LEAF, -.3, .25, 0, { sy: .3 })],
    champignon: () => [cyl(.3, .4, .8, '#fff3df', 0, .4, 0), dome(.85, RED, 0, .7, 0, { sy: .85 }), cyl(.85, .5, .1, '#ffe3c9', 0, .67, 0), ...[[0, 1.4, 0], [.5, 1.1, .35], [-.5, 1.1, .35], [.1, 1.05, .7], [-.3, 1.2, -.4], [.5, 1.1, -.4]].map(([x, y, z]) => ball(.15, '#fff', x, y, z, { n: 8, m: 6 }))],
    canard: () => [ball(.75, '#ffd21f', 0, .6, 0, { sz: 1.2, sy: .8 }), ball(.48, '#ffd21f', 0, 1.35, .5), cone(.2, .45, '#ff8a00', 0, 1.28, 1.05, { rx: PI / 2 }), ball(.07, '#111', -.2, 1.48, .92), ball(.07, '#111', .2, 1.48, .92), cone(.3, .5, '#ffc400', 0, .85, -.95, { rx: -.9 }), ball(.4, '#ffc400', -.65, .65, 0, { sx: .4, sy: .7 }), ball(.4, '#ffc400', .65, .65, 0, { sx: .4, sy: .7 })],
    lapin: () => [ball(.65, '#fff', 0, .6, 0, { sz: 1.15 }), ball(.46, '#fff', 0, 1.3, .45), ball(.16, '#fff', -.2, 1.95, .35, { sy: 2.6 }), ball(.16, '#fff', .2, 1.95, .35, { sy: 2.6 }), ball(.09, '#ffb0c4', -.2, 1.95, .46, { sy: 2.6 }), ball(.09, '#ffb0c4', .2, 1.95, .46, { sy: 2.6 }), ball(.06, '#111', -.18, 1.38, .87), ball(.06, '#111', .18, 1.38, .87), ball(.07, '#ff6f91', 0, 1.24, .92), ball(.25, '#ffe9ef', 0, .7, -.8), ball(.2, '#fff', -.35, .15, .5), ball(.2, '#fff', .35, .15, .5)],
    banc: () => [box(2.4, .12, .7, '#c97a3d', 0, .7, 0), box(2.4, .25, .1, '#c97a3d', 0, 1.1, -.35), box(2.4, .25, .1, '#c97a3d', 0, 1.45, -.4), ...[-.95, .95].flatMap(x => [box(.12, .7, .7, DARK, x, .35, 0), box(.12, 1, .1, DARK, x, 1.15, -.42)])],
    buisson: () => [ball(.7, LEAF, 0, .5, 0), ball(.55, '#57c25b', .6, .4, .1), ball(.55, '#2f9a45', -.6, .4, .05), ball(.45, '#57c25b', 0, .45, .5), ...around(6, a => ball(.1, RED, Math.cos(a) * .7, .75, Math.sin(a) * .5, { n: 8, m: 6 }))],
    arbre: () => treeTop('#4cbb55', '#35a048'), cerisier: () => treeTop('#ff9fc6', '#ff7fb2'),
    sapin: () => [cyl(.2, .25, .6, WOOD, 0, .3, 0), cone(1.05, 1.3, '#1f7a4a', 0, 1.1, 0), cone(.82, 1.2, '#279058', 0, 1.8, 0), cone(.56, 1.1, '#33a868', 0, 2.5, 0)],
    fontaine: () => [cyl(1.5, 1.6, .5, '#cfd3da', 0, .25, 0, { n: 28 }), cyl(1.32, 1.32, .06, '#45c4ee', 0, .52, 0, { n: 28 }), cyl(.2, .3, 1.1, '#cfd3da', 0, .9, 0), cyl(.75, .3, .3, '#cfd3da', 0, 1.5, 0), cyl(.65, .65, .06, '#45c4ee', 0, 1.66, 0), cone(.2, .9, '#a5e8ff', 0, 2, 0), ...around(6, a => ball(.12, '#a5e8ff', Math.cos(a) * .9, .95, Math.sin(a) * .9, { sy: 2, n: 8, m: 6 }))],
    maison: () => [box(2.2, 1.6, 2, '#fff1d8', 0, .8, 0), plate([[-1.35, 0], [1.35, 0], [0, 1.15]], 2.2, RED, 0, 1.6, 0), box(.5, .95, .08, '#5b3420', 0, .48, 1), ...[-.7, .7].flatMap(x => [box(.46, .46, .08, '#8bdcff', x, .95, 1), box(.08, .46, .6, '#8bdcff', Math.sign(x) * 1.1, .95, 0)]), box(.3, .8, .3, '#b3564a', .65, 2.3, -.4)],
    manege: () => [cyl(1.6, 1.7, .3, '#7b4bd6', 0, .15, 0, { n: 28 }), cyl(.25, .25, 2, '#ffce3a', 0, 1.2, 0), cone(1.8, 1, '#ff5f8f', 0, 2.6, 0, { n: 12 }), cyl(1.8, 1.8, .2, '#fff', 0, 2.1, 0, { n: 12 }), ball(.2, '#ffce3a', 0, 3.2, 0), ...around(6, (a, i) => [cyl(.04, .04, 1.8, '#fff', Math.cos(a) * 1.15, 1.2, Math.sin(a) * 1.15, { n: 6 }), ball(.28, ['#4dd2ff', '#ffe14d', '#ff9cc4'][i % 3], Math.cos(a) * 1.15, 1 + i % 2 * .3, Math.sin(a) * 1.15, { sy: .8 })])],
    grandeRoue: () => [ring(2, .1, '#fff', 0, 2.7, .25, { n: 36 }), ring(2, .1, '#fff', 0, 2.7, -.25, { n: 36 }), ball(.3, '#ffce3a', 0, 2.7, 0, { sz: 1.4 }), ...around(8, (a, i) => [box(2, .07, .07, '#ff5f8f', Math.cos(a), 2.7 + Math.sin(a), .25, { rz: a }), rbox(.55, .5, .6, .12, [RED, '#ffce3a', '#2fb6e8', '#7b4bd6'][i % 4], Math.cos(a) * 2, 2.5 + Math.sin(a) * 2, 0)]), box(.16, 3, .16, '#7b4bd6', .65, 1.35, .5, { rz: .45 }), box(.16, 3, .16, '#7b4bd6', -.65, 1.35, .5, { rz: -.45 }), box(.16, 3, .16, '#7b4bd6', .65, 1.35, -.5, { rz: .45 }), box(.16, 3, .16, '#7b4bd6', -.65, 1.35, -.5, { rz: -.45 }), box(3.2, .18, 1.6, '#5a31ad', 0, .09, 0)],

    // Plage
    etoileMer: () => [plate(star(5, 1, .48), .2, '#ff7a3d', 0, .17, 0, { rx: -PI / 2 }), ...around(5, a => ball(.09, '#ffd3a8', Math.cos(a) * .5, .33, Math.sin(a) * .5, { n: 6, m: 5 }), -PI / 2)],
    coquillage: () => [dome(.9, '#ffd0dc', 0, 0, 0, { sy: .6 }), ...[-.6, -.3, 0, .3, .6].map(i => box(.07, .1, 1.35, '#ff9db6', i * .8, .5 - Math.abs(i) * .28, .05, { ry: i * .6 })), rbox(.6, .2, .3, .08, '#ff9db6', 0, .12, -.85)],
    ballon: () => [...[0, 1, 2, 3, 4, 5].map(i => part(new T3.SphereGeometry(1, 6, 14, i * PI / 3, PI / 3), [RED, '#fff', '#2f9be8', '#fff', '#ffce3a', '#fff'][i], 0, 1, 0, { rx: .5 })), cyl(.2, .2, .05, '#fff', 0, 1.87, .48, { rx: .5 })],
    crabe: () => [ball(.8, '#f0402a', 0, .55, 0, { sy: .55, sz: .75 }), ...[-1, 1].flatMap(s => [ball(.3, '#f0402a', s * 1.05, .7, .5), cone(.16, .4, '#ff6a4d', s * 1.15, .95, .6, { rx: .4 }), cone(.13, .35, '#ff6a4d', s * .95, .95, .65, { rx: .4 }), ...[-.35, 0, .3].map(z => cyl(.07, .05, .6, '#c92c18', s * .9, .3, z, { rz: s * .9, n: 6 })), cyl(.05, .05, .4, '#f0402a', s * .25, 1.05, .35, { n: 6 })]), ...eyes(.25, 1.28, .35, .14)],
    seau: () => [cyl(.7, .5, 1, '#2f9be8', 0, .5, 0), cyl(.73, .73, .1, '#ffce3a', 0, 1, 0), dome(.62, '#eccb8a', 0, 1, 0, { sy: .5 }), ring(.68, .05, '#ffce3a', 0, 1, 0, { arc: PI }), box(.12, .9, .06, RED, .3, 1.5, 0, { rz: -.3 })],
    parasol: () => [cyl(.06, .06, 2.4, '#fff', 0, 1.2, 0, { n: 8 }), ...Array.from({ length: 8 }, (_, i) => part(new T3.ConeGeometry(1.5, .75, 3, 1, false, i * PI / 4, PI / 4), i % 2 ? '#fff' : RED, 0, 2.4, 0)), ball(.11, '#ffce3a', 0, 2.82, 0)],
    transat: () => [box(1, .1, 1.5, '#2fb6c9', 0, .5, .4), box(1, .1, 1.1, '#2fb6c9', 0, .9, -.65, { rx: .85 }), ...[-.3, .1].map(x => box(.16, .12, 1.5, '#fff', x + .1, .5, .4)), ...[-.5, .5].flatMap(x => [box(.09, .5, .09, WOOD, x, .25, 1), box(.09, .5, .09, WOOD, x, .25, -.3)])],
    palmier: () => [...[0, 1, 2, 3, 4].map(i => cyl(.2, .26, .62, i % 2 ? '#b57a45' : '#9c6535', i * i * .035, .3 + i * .56, 0, { rz: -.05 * i })), ...around(7, a => ball(.8, '#2fa84f', .6 + Math.cos(a) * .75, 2.85, Math.sin(a) * .75, { sx: 1, sy: .13, sz: .3, ry: -a })), ball(.2, '#6b3d1e', .45, 2.6, .2), ball(.2, '#6b3d1e', .75, 2.6, -.1)],
    chateau: () => [rbox(2.2, .9, 2.2, .1, '#e9c481', 0, .45, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, z]) => [cyl(.42, .5, 1.6, '#f3d494', x, .8, z, { n: 14 }), cone(.48, .6, '#e9c481', x, 1.9, z)]), cyl(.6, .7, 1.7, '#f3d494', 0, 1.5, 0), cone(.7, .8, '#e9c481', 0, 2.7, 0), cyl(.03, .03, .8, '#fff', 0, 3.3, 0, { n: 6 }), box(.5, .3, .03, RED, .26, 3.5, 0), box(.5, .65, .06, '#8a5f2c', 0, .33, 1.1)],
    voilier: () => [plate([[-1.7, .35], [2, .5], [1.35, -.4], [-1.4, -.4]], .9, '#fff', 0, .5, 0), box(3.1, .14, 1.05, '#2f6fe8', 0, .55, 0), cyl(.06, .06, 3.4, WOOD, .2, 2.4, 0, { n: 8 }), plate([[0, 0], [-1.5, 0], [0, 2.8]], .05, '#ff5f5f', .1, 1.2, 0), plate([[0, 0], [1.4, 0], [0, 2.3]], .05, '#fff', .32, 1.2, 0)],
    phare: () => [cyl(1.4, 1.6, .5, '#8d8f9c', 0, .25, 0), ...[0, 1, 2, 3, 4].map(i => cyl(.95 - (i + 1) * .08, .95 - i * .08, .85, i % 2 ? '#fff' : RED, 0, .92 + i * .85, 0, { n: 24 })), cyl(.85, .85, .14, DARK, 0, 4.8, 0), cyl(.45, .45, .7, '#ffe97a', 0, 5.2, 0), cone(.65, .6, RED, 0, 5.85, 0), box(.45, .8, .1, '#5b3420', 0, .9, .93)],

    // Ville
    cone: () => [box(1.1, .12, 1.1, '#ff6a13', 0, .06, 0), cone(.45, 1.3, '#ff6a13', 0, .75, 0), cyl(.22, .3, .25, '#fff', 0, .75, 0)],
    passant: () => person('#ff5f5f', '#5b3420', '#ffd1a8'), passante: () => person('#ffce3a', '#22190f', '#b9794a'),
    borne: () => [cyl(.38, .42, 1, RED, 0, .5, 0), dome(.4, RED, 0, 1, 0), cyl(.5, .5, .12, RED, 0, .1, 0), cyl(.16, .16, 1.05, '#ffce3a', 0, .7, 0, { rz: PI / 2 }), ball(.12, '#ffce3a', 0, 1.42, 0)],
    poubelle: () => [cyl(.5, .42, 1.1, '#2f8f5b', 0, .55, 0), cyl(.55, .55, .14, '#1f6b42', 0, 1.15, 0), dome(.45, '#1f6b42', 0, 1.2, 0, { sy: .5 })],
    feu: () => [cyl(.3, .4, .2, DARK, 0, .1, 0), cyl(.09, .09, 2.2, DARK, 0, 1.2, 0, { n: 8 }), rbox(.55, 1.35, .45, .1, DARK, 0, 2.7, 0), ball(.16, RED, 0, 3.1, .2), ball(.16, '#ffb01f', 0, 2.7, .2), ball(.16, '#2fd160', 0, 2.3, .2)],
    voiture: () => car('#e3132f'), voitureBleue: () => car('#2f7fe8'), taxi: () => car('#ffc928', true),
    bus: () => [rbox(4.6, 1.9, 1.6, .2, '#ff6a13', 0, 1.35, 0), box(4.2, .65, 1.64, '#2f4858', 0, 1.7, 0), ...[-1.4, -.5, .4, 1.3].map(x => box(.12, .7, 1.68, '#ff6a13', x, 1.7, 0)), box(.06, .85, 1.35, '#2f4858', 2.3, 1.6, 0), box(4.62, .12, 1.63, '#fff', 0, 1.05, 0), ...wheels(1.45, .75, .4)],
    immeuble: () => tower(2, 4.2, '#ff8f6b', '#2f4858', 3, 5, '#ffe58a'), immeubleBleu: () => tower(2, 5.4, '#4fa9d8', '#1f3f63', 3, 7, '#fff3b0'), immeubleRose: () => [...tower(2, 3.4, '#f7b6c8', '#6a3558', 3, 4, '#fff3b0'), cyl(.35, .35, .6, WOOD, .5, 3.85, -.4), cone(.42, .35, DARK, .5, 4.3, -.4)],
    gratteCiel: () => [...tower(2.2, 5, '#5a5fd8', '#a9e4ff', 4, 8, '#fff3b0'), box(1.6, 2, 1.6, '#6d72ea', 0, 6, 0), ...windows(1.6, 1.6, 5.2, 6.9, 3, 3, '#a9e4ff', '#fff3b0').map(p => p), box(1, 1, 1, '#8186f7', 0, 7.5, 0), cone(.4, 1.2, '#fff', 0, 8.6, 0), cyl(.04, .04, 1.2, RED, 0, 9.4, 0, { n: 6 })],

    // Espace
    etoile: () => [plate(star(5, 1, .5), .3, '#ffd93b', 0, .95, 0), ball(.09, '#111', -.2, 1, .23), ball(.09, '#111', .2, 1, .23)],
    meteorite: () => [rock(.9, '#8f86a8', 0, .8, 0, { sx: 1.1 }), ball(.25, '#6e6588', .4, 1.2, .55), ball(.2, '#6e6588', -.4, .9, .75), ball(.22, '#6e6588', 0, 1.5, .1)],
    alien: () => [cone(.6, 1, '#6fe04a', 0, .5, 0), ball(.7, '#6fe04a', 0, 1.4, 0, { sx: 1.15 }), ball(.34, '#fff', 0, 1.5, .52), ball(.18, '#111', 0, 1.5, .82), cyl(.04, .04, .6, '#6fe04a', -.35, 2.2, 0, { rz: .3, n: 6 }), cyl(.04, .04, .6, '#6fe04a', .35, 2.2, 0, { rz: -.3, n: 6 }), ball(.13, '#ff5fa2', -.44, 2.5, 0), ball(.13, '#ff5fa2', .44, 2.5, 0)],
    satellite: () => [rbox(.8, .9, .8, .1, '#ffce3a', 0, 1, 0), ...[-1, 1].flatMap(s => [box(1.3, .06, .8, '#2f6fe8', s * 1.2, 1, 0, { rx: .5 }), ...[0, 1, 2].map(i => box(.04, .08, .82, '#cfe4ff', s * (.8 + i * .4), 1, 0, { rx: .5 }))]), dome(.5, '#fff', 0, 1.65, 0, { rx: PI, sy: .5 }), cyl(.04, .04, .4, '#fff', 0, 1.65, 0, { n: 6 }), ball(.1, RED, 0, 1.9, 0), cone(.3, .4, '#aab', 0, .4, 0)],
    fusee: () => [cyl(.6, .5, 2, '#fff', 0, 1.5, 0), cone(.6, 1.1, RED, 0, 3.05, 0), cyl(.61, .6, .2, RED, 0, 2.3, 0), ball(.27, '#4dd2ff', 0, 1.85, .5), ring(.27, .06, '#8d8f9c', 0, 1.85, .56), ...around(3, a => plate([[0, 0], [.7, -.7], [.7, -.1], [0, .9]], .12, RED, Math.cos(a) * .45, .85, Math.sin(a) * .45, { ry: -a })), cyl(.3, .4, .4, '#8d8f9c', 0, .35, 0), cone(.28, .4, '#ffb01f', 0, .1, 0, { rx: PI })],
    soucoupe: () => [ball(1.5, '#a9b3d9', 0, .7, 0, { sy: .28, n: 26 }), dome(.7, '#8ff0ff', 0, .95, 0), ball(.3, '#6fe04a', 0, 1.2, 0), ...around(9, (a, i) => ball(.14, ['#ff5fa2', '#ffe14d', '#6fe04a'][i % 3], Math.cos(a) * 1.25, .72, Math.sin(a) * 1.25, { n: 8, m: 6 })), cyl(.5, .7, .3, '#7d88b5', 0, .25, 0)],
    lune: () => planet('#e9e6da', '#cbc6b4'), mars: () => planet('#f0693c', '#c94a22'), terre: () => planet('#2f8fe8', '#4cbb55'),
    saturne: () => [ball(1, '#ffb74d', 0, 1.1, 0, { n: 28, m: 18 }), ring(.99, .06, '#ff9340', 0, 1.25, 0, { rx: PI / 2, n: 32 }), ring(.93, .05, '#ffd58a', 0, .8, 0, { rx: PI / 2, n: 32 }), ring(1.6, .2, '#ffe2a8', 0, 1.1, 0, { rx: PI / 2 + .3, sz: .25, n: 40 }), ring(2.05, .13, '#ff8fa8', 0, 1.1, 0, { rx: PI / 2 + .3, sz: .25, n: 40 })],

    // Bonus
    piment: () => [part(new T3.CapsuleGeometry(.32, .7, 4, 12), RED, 0, .9, 0, { rz: .3 }), cone(.3, .8, RED, .32, .25, 0, { rx: PI, rz: -.35 }), cyl(.12, .3, .2, LEAF, -.2, 1.55, 0, { rz: .3 }), cyl(.05, .05, .4, LEAF, -.32, 1.8, 0, { rz: .5, n: 6 })],
    aimant: () => [ring(.6, .22, RED, 0, 1.1, 0, { arc: PI }), box(.42, .6, .42, RED, -.6, .85, 0), box(.42, .6, .42, RED, .6, .85, 0), box(.44, .4, .44, '#eef', -.6, .4, 0), box(.44, .4, .44, '#eef', .6, .4, 0)],
  };
  for (const k in defs) { let g; Object.defineProperty(MODELS, k, { enumerable: true, get: () => g || (g = bake(defs[k]())) }); }
}
