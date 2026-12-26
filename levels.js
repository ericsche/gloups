// Niveaux : 5 paliers de taille par thème. Un objet = [modèle, nombre, taille, mouvement].
// Mouvements : loop (circuit), walk (se promène et fuit), hop (saute), orbit (tourne autour du centre), pile (empilé).
const H = 26; // demi-largeur du terrain
const LEVELS = [
  { name: 'Table à sushis', rain: 'Pluie de makis !', outer: '#7d1f2d', belt: 15, tiers: [
    [['maki', 14, .62], ['makiThon', 12, .62, 'pile'], ['wasabi', 10, .6], ['nigiri', 12, .78], ['crevette', 12, .78]],
    [['onigiri', 10, 1.05, 'walk'], ['temaki', 8, .95], ['soja', 6, .95], ['nigiri', 12, 1.15, 'loop']],
    [['ramen', 7, 1.8], ['theiere', 5, 1.8], ['lanterne', 4, 1.6]],
    [['chat', 4, 2.5], ['bateauSushi', 3, 3.1]],
    [['torii', 2, 4.4]]] },
  { name: 'Goûter pétillant', rain: 'Pluie de canettes !', outer: '#0f6f86', tiers: [
    [['cola', 18, .6, 'pile'], ['orangeade', 9, .6], ['cupcake', 12, .65], ['donut', 12, .75, 'hop'], ['hotdog', 9, .8]],
    [['frites', 9, 1], ['glace', 7, .85], ['pizza', 9, 1.15], ['popcorn', 6, 1], ['cola', 6, 1, 'walk']],
    [['burger', 8, 1.8], ['bouteille', 6, 1.45], ['donut', 4, 1.9, 'hop']],
    [['gateau', 5, 2.7], ['distributeur', 3, 2.4]],
    [['foodtruck', 2, 4.2, 'loop', 17], ['burger', 1, 4.8]]] },
  { name: 'Au parc', rain: 'Pluie de fleurs !', outer: '#2c8a4b', tiers: [
    [['fleur', 22, .55], ['tulipe', 18, .55], ['champignon', 14, .65], ['canard', 10, .7, 'walk']],
    [['lapin', 12, 1, 'hop'], ['buisson', 10, 1.15], ['banc', 8, 1.2]],
    [['arbre', 7, 1.8], ['cerisier', 6, 1.8], ['sapin', 6, 1.7]],
    [['fontaine', 3, 2.8], ['maison', 4, 2.9]],
    [['manege', 1, 4.2], ['grandeRoue', 1, 4.8]]] },
  { name: 'Plage géante', rain: 'Pluie de ballons !', outer: '#1597b8', tiers: [
    [['etoileMer', 18, .7], ['coquillage', 18, .6], ['crabe', 14, .75, 'walk'], ['ballon', 10, .65, 'hop']],
    [['seau', 9, .95], ['ballon', 8, 1.1, 'hop'], ['transat', 9, 1.2]],
    [['parasol', 10, 1.9], ['palmier', 8, 2]],
    [['chateau', 4, 2.8], ['voilier', 3, 3.1, 'loop', 20]],
    [['phare', 2, 3.9], ['crabe', 1, 4.6, 'walk']]] },
  { name: 'Grande ville', rain: 'Embouteillage du ciel !', outer: '#5b6b7d', roads: true, tiers: [
    [['cone', 16, .6], ['passant', 14, .55, 'walk'], ['passante', 14, .55, 'walk'], ['borne', 12, .5], ['poubelle', 10, .5]],
    [['voiture', 8, 1.2, 'loop', 9], ['voitureBleue', 7, 1.2, 'loop', 19.5], ['taxi', 6, 1.2, 'loop', 9], ['feu', 8, .8], ['arbre', 9, 1.1]],
    [['bus', 5, 2, 'loop', 19.5], ['maison', 8, 1.9]],
    [['immeuble', 5, 2.6], ['immeubleRose', 5, 2.6], ['immeubleBleu', 4, 2.8]],
    [['gratteCiel', 3, 3.9]]] },
  { name: 'Festin spatial', rain: "Pluie d'étoiles !", outer: '#1a1040', tiers: [
    [['etoile', 26, .65], ['meteorite', 22, .65, 'orbit'], ['alien', 16, .65, 'walk']],
    [['satellite', 9, 1.2, 'orbit'], ['alien', 6, 1.1, 'walk'], ['fusee', 8, .95]],
    [['soucoupe', 7, 1.9, 'orbit'], ['lune', 6, 1.7]],
    [['mars', 3, 2.7], ['terre', 3, 2.9]],
    [['saturne', 2, 4.8]]] },
];
// À partir du niveau 7 : mélange tiré au hasard dans tous les mondes, différent à chaque partie.
function makeLevel(n) {
  if (n < LEVELS.length) return LEVELS[n];
  const pick = a => a[Math.random() * a.length | 0], base = pick(LEVELS), more = Math.min(1.5, 1 + (n - LEVELS.length) * .06);
  const tiers = [0, 1, 2, 3, 4].map(k => {
    const all = LEVELS.flatMap(l => l.tiers[k]), out = [], want = [5, 4, 4, 3, 2][k], total = [62, 28, 17, 8, 3][k] * (k < 3 ? more : 1);
    while (out.length < want) { const g = pick(all); if (!out.some(o => o[0] === g[0])) out.push(g); }
    return out.map(g => [g[0], Math.max(1, Math.round(total / want)), g[2], g[3], g[4]]);
  });
  return { name: 'Grand mélange', rain: 'Il pleut de tout !', outer: base.outer, belt: base.belt, roads: base.roads, ground: LEVELS.indexOf(base), tiers };
}
// Sols dessinés (canvas de S pixels pour 2H unités)
const GROUNDS = [
  (c, S, u) => { // bois laqué, tapis roulant
    for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#f0c48a' : '#eab878'; c.fillRect(0, i * S / 13, S, S / 13 + 1); c.fillStyle = '#d9a262'; for (let j = 0; j < 3; j++) c.fillRect((i * 211 + j * 397) % S, i * S / 13, 3, S / 13); c.fillRect(0, i * S / 13, S, 2); }
    for (const [x, y, r] of [[.27, .3, .1], [.74, .72, .12], [.72, .26, .08], [.27, .74, .08]]) { c.fillStyle = '#fff6e6'; c.beginPath(); c.arc(x * S, y * S, r * S, 0, 7); c.fill(); c.strokeStyle = '#d7263d'; c.lineWidth = S * .008; c.beginPath(); c.arc(x * S, y * S, r * S * .86, 0, 7); c.stroke(); }
    road(c, S, u, 15, 3.4, '#39424f', '#8f9bab', '#8f9bab');
    c.strokeStyle = '#76828f'; c.lineWidth = 2.8 * u; c.setLineDash([.12 * u, .63 * u]); c.strokeRect((H - 15) * u, (H - 15) * u, 30 * u, 30 * u); c.setLineDash([]);
  },
  (c, S) => { // nappe vichy
    const n = 16, q = S / n; c.fillStyle = '#fff'; c.fillRect(0, 0, S, S); c.fillStyle = 'rgba(28,176,200,.38)';
    for (let i = 0; i < n; i += 2) { c.fillRect(i * q, 0, q, S); c.fillRect(0, i * q, S, q); }
  },
  (c, S, u) => { // pelouse, allées, mare
    for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#8ddb6a' : '#7fd05e'; c.fillRect(i * S / 12, 0, S / 12 + 1, S); }
    c.strokeStyle = '#f3dfae'; c.lineWidth = 4 * u; c.beginPath(); c.moveTo(0, S * .3); c.bezierCurveTo(S * .4, S * .1, S * .5, S * .9, S, S * .68); c.stroke(); c.beginPath(); c.moveTo(S * .62, 0); c.bezierCurveTo(S * .5, S * .4, S * .3, S * .6, S * .3, S); c.stroke();
    c.fillStyle = '#e9f7c0'; c.beginPath(); c.ellipse(S * .78, S * .32, S * .135, S * .105, 0, 0, 7); c.fill(); c.fillStyle = '#55c8ee'; c.beginPath(); c.ellipse(S * .78, S * .32, S * .12, S * .09, 0, 0, 7); c.fill();
    c.fillStyle = '#6bbd4c'; for (let i = 0; i < 160; i++) c.fillRect(i * 379 % S, i * 613 % S, 4, 9);
  },
  (c, S, u) => { // sable et vagues
    c.fillStyle = '#ffe0a0'; c.fillRect(0, 0, S, S); c.fillStyle = '#f5cf86'; for (let i = 0; i < 500; i++) { c.beginPath(); c.arc(i * 379 % S, i * 613 % S, 2 + i % 3, 0, 7); c.fill(); }
    [['#fff3cf', 7.5], ['#8fe4ee', 6.3], ['#43c6df', 4.4]].forEach(([k, w]) => { c.fillStyle = k; for (let s = 0; s < 4; s++) { c.save(); c.translate(S / 2, S / 2); c.rotate(s * Math.PI / 2); c.translate(-S / 2, -S / 2); c.beginPath(); c.moveTo(0, 0); for (let x = 0; x <= S; x += 8) c.lineTo(x, (w * .62 + Math.sin(x / S * Math.PI * 12) * .4) * u); c.lineTo(S, 0); c.fill(); c.restore(); } });
  },
  (c, S, u) => { // ville
    c.fillStyle = '#cfd6d2'; c.fillRect(0, 0, S, S); c.strokeStyle = '#b9c2bf'; c.lineWidth = 2; for (let i = 0; i < 40; i++) { c.beginPath(); c.moveTo(i * S / 40, 0); c.lineTo(i * S / 40, S); c.moveTo(0, i * S / 40); c.lineTo(S, i * S / 40); c.stroke(); }
    c.fillStyle = '#93d873'; for (const [x, y] of [[-14.2, -14.2], [14.2, 14.2], [-14.2, 14.2], [14.2, -14.2]]) { c.beginPath(); c.roundRect((x + H - 3) * u, (y + H - 3) * u, 6 * u, 6 * u, u); c.fill(); }
    road(c, S, u, 9, 4, '#4b5160', '#4b5160', '#ffd94a'); road(c, S, u, 19.5, 4.4, '#4b5160', '#4b5160', '#ffd94a');
    c.fillStyle = '#fff'; for (const a of [9, 19.5]) for (const [sx, sy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) for (let i = -2; i < 3; i++) sx ? c.fillRect((sx * a + H - 1.7) * u, (i * .75 + H - .2) * u, 3.4 * u, .4 * u) : c.fillRect((i * .75 + H - .2) * u, (sy * a + H - 1.7) * u, .4 * u, 3.4 * u);
  },
  (c, S, u) => { // espace
    const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * .7); g.addColorStop(0, '#5b35a8'); g.addColorStop(.6, '#38217d'); g.addColorStop(1, '#241556'); c.fillStyle = g; c.fillRect(0, 0, S, S);
    c.strokeStyle = 'rgba(180,160,255,.35)'; c.lineWidth = .12 * u; for (const r of [7, 12, 17, 22]) { c.beginPath(); c.arc(S / 2, S / 2, r * u, 0, 7); c.stroke(); }
    for (let i = 0; i < 420; i++) { c.fillStyle = ['#fff', '#ffe9a8', '#ffb3de'][i % 3]; c.beginPath(); c.arc(i * 379 % S, i * 613 % S, 1 + i % 4 * .8, 0, 7); c.fill(); }
  },
];
function road(c, S, u, a, w, col, col2, dash) {
  c.lineJoin = 'round';
  for (const [k, lw] of [['rgba(0,0,0,.18)', w + .5], [col, w], [col2, w - .6]]) { c.strokeStyle = k; c.lineWidth = lw * u; c.strokeRect((H - a) * u, (H - a) * u, 2 * a * u, 2 * a * u); }
  c.strokeStyle = dash; c.lineWidth = .16 * u; c.setLineDash([u, u]); c.strokeRect((H - a) * u, (H - a) * u, 2 * a * u, 2 * a * u); c.setLineDash([]);
}
