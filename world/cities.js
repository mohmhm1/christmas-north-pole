// The three stops on Sleigh Run. Every building has a chimney whose top is at y = TOP, so a present always falls to the same height.
import { THREE, rnd, lerp, smooth, canvas, tex, mat, box as round, sph, cyl, cone, tor, taper, prism, Batch } from './kit.js';
import { sheet, LITE } from './real.js';
import { landmark } from './landmark.js';
export const TOP = 8, COL = 11, ROW = 20;
// two hundred houses are on screen at once, so small parts are plain boxes; only landmarks get rounded edges
const box = (w, h, d, r = 0) => r >= .9 ? round(w, h, d, r) : new THREE.BoxGeometry(w, h, d);
const flat = g => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
const hip = (w, h, d) => flat(cone(1, 1, 4).rotateY(Math.PI / 4).scale(w * .7072, h, d * .7072)).translate(0, h / 2, 0);
const kit = () => ({ b: new Batch(), g: new Batch() });
const done = (K, o) => ({ body: K.b.geometry(), glow: K.g.geometry(), ...o });
const far = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, fog: false, ...o });
// what's on the horizon: hills fading into the haze, land for things to stand on, and the generated landmarks
const hills = (G, C, base, high, z, mix, seed) => { const n = 160, p = [], ix = []; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * 1500, a = i * .13 + seed, h = high * (.45 + .3 * Math.sin(a) + .2 * Math.sin(a * 2.3 + 1) + .08 * Math.sin(a * 7.1)); p.push(x, -3, z, x, Math.max(1, h), z); if (i < n) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); G.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(base).lerp(new THREE.Color(C.fog), mix), fog: false, side: THREE.DoubleSide }))); };
const mound = (b, c, x, z, w, h, d) => b.add(new THREE.SphereGeometry(1, 40, 10, 0, 6.2832, 0, Math.PI / 2).scale(w / 2, h, d / 2), c, [x, -.5, z]);
// [name, height in metres, x, y, z, turn, look]
const place = (G, C, list) => { for (const [n, h, x, y, z, turn, o] of list) landmark(n, { haze: C.fog, ...o }).then(m => { m.scale.setScalar(h / m.userData.size[1]); m.position.set(x, y, z); m.rotation.y = turn; G.add(m); }).catch(e => console.warn('landmark', n, e)); };
const tile = (draw, glow) => { const c = canvas(330, 600, q => draw(q)), e = canvas(330, 600, q => { q.fillStyle = '#000'; q.fillRect(0, 0, 330, 600); glow(q); }); return { map: tex(c), emissiveMap: tex(e) }; };
const pool = (q, x, y, r, c) => { const g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(x - r, y - r, r * 2, r * 2); };
const speck = (q, cols, n, x0, y0, w, h) => { for (let i = 0; i < n; i++) { q.fillStyle = cols[i % cols.length]; q.globalAlpha = .35; q.fillRect(x0 + rnd(w), y0 + rnd(h), rnd(1, 5), rnd(1, 5)); } q.globalAlpha = 1; };
// one plot is 11 by 20 metres: house in the middle, street along the bottom
const street = (base, specks, road, line) => q => { q.fillStyle = base; q.fillRect(0, 0, 330, 600); speck(q, specks, 900, 0, 0, 330, 600); q.fillStyle = '#8d8a86'; q.fillRect(0, 468, 330, 132); q.fillStyle = road; q.fillRect(0, 482, 330, 104); speck(q, ['#ffffff', '#000000'], 260, 0, 482, 330, 104); q.fillStyle = line; for (let x = 10; x < 330; x += 66) q.fillRect(x, 531, 36, 5); };

function sydney(C) {
  const T = kit(); T.b.add(cyl(1.5, 1.8, 20, 24), '#d6cfc0', [0, 10, 0]).add(cyl(3.0, 1.7, 1.6, 28), '#d8a63f', [0, 20.8, 0]).add(cyl(3.1, 3.0, 2.0, 28), '#c08c2c', [0, 22.6, 0]).add(cyl(1.7, 3.1, 1.4, 28), '#d8a63f', [0, 24.3, 0]).add(cyl(.12, .3, 7, 8), '#e8e8ea', [0, 28, 0]).add(box(9, 6, 8.6, .1), '#b9b4aa', [0, 3, 0]); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; T.g.add(box(.6, .7, .1, .01), '#ffffff', [Math.sin(a) * 3.07, 22.7, Math.cos(a) * 3.07], [0, a, 0]); } for (const y of [2, 4.4]) for (let i = 0; i < 6; i++) T.g.add(box(.9, 1.2, .06, .01), '#ffffff', [-3.6 + i * 1.44, y, 4.33]);
  // across the harbour: the Opera House, the bridge, downtown
  const G = new THREE.Group(), s = new Batch(), city = { lit: .42, flood: .22, tint: '#9fb4e6' }; hills(G, C, '#1c3550', 34, -260, .62, 2); hills(G, C, '#173043', 20, -190, .35, 7);
  mound(s, '#1d3b35', -190, -90, 300, 7, 130); mound(s, '#1d3b35', 262, -60, 250, 9, 150); mound(s, '#23403a', -72, 4, 150, 3, 70);
  G.add(s.mesh(far({ emissive: '#0c1a20', emissiveIntensity: .8 }), { cast: false, receive: false }));
  place(G, C, [['opera', 40, -74, 1.5, 14, 1.95, { flood: .75, tint: '#fff2de', glow: .5, far: .06 }], ['bridge', 58, 78, -1, -46, -.12, { flood: 1.7, tint: '#ffd9ae', far: .16 }], ['sydneycbd', 104, -178, 3, -84, .35, { ...city, far: .16 }], ['sydneycbd', 74, -262, 3, -70, 2.2, { ...city, far: .24 }], ['sydneycbd', 66, 246, 5, -88, 3.6, { ...city, far: .26 }], ['sydneycbd', 58, 326, 4, -80, 1.2, { ...city, far: .3 }]]);
  return { town: 'sydney', houses: [{ cx: 1.8, gy: 6.5 }, { cx: 0, gy: 6.6 }, { cx: 1.8, gy: 6.3 }], chimney: ['#c4694a', '#e9dcc2'], kinds: [0, 2], tower: done(T, { r: 3.1, h: 26 }), backdrop: G, ground: tile(street('#3d6a45', ['#2f5838', '#57855a', '#7a9a5a'], '#3b414c', '#f0e6c8'), q => { pool(q, 60, 474, 120, 'rgba(255,190,110,.75)'); pool(q, 250, 474, 90, 'rgba(255,180,100,.4)'); }), beyond: { color: '#12355c', roughness: .22, metalness: .3 } };
}

function cairo(C) {
  const T = kit(); T.b.add(box(8.4, 21, 8, .06), '#c9ab7c', [0, 10.5, 0]).add(box(9, .5, 8.6, .04), '#e8cfa2', [0, 21.1, 0]).add(cyl(.1, .16, 6, 8), '#b9bec6', [1.6, 24, 0]).add(cyl(1.1, 1.1, 1.8, 20), '#3f79a8', [-2, 22.3, 0]); for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { T.b.add(box(1.5, .5, .7, .03), '#e8cfa2', [-3 + i * 2, 2.1 + j * 2.8, 4.2]); T.g.add(box(1.1, 1.3, .06, .01), '#ffffff', [-3 + i * 2, 3.2 + j * 2.8, 4.03]); }
  // the pyramids, the Sphinx and Cairo Tower
  const G = new THREE.Group(), s = new Batch(), gl = new Batch(), stone = { flood: .3, tint: '#ffb27a' }; hills(G, C, '#8a5a3c', 26, -290, .6, 4); hills(G, C, '#7a4c30', 15, -210, .3, 9);
  mound(s, '#a5784a', -20, -60, 420, 5, 170); mound(s, '#9a6e44', 176, -30, 150, 24, 110); mound(s, '#a5784a', -230, -10, 160, 7, 90);
  place(G, C, [['pyramid', 84, -52, 2, -56, .55, { ...stone, far: .1 }], ['pyramid', 78, 62, 2, -110, .55, { ...stone, far: .24 }], ['pyramid', 40, 6, 2, -150, .55, { ...stone, far: .34 }], ['sphinx', 33, 4, 2.5, 40, -1.05, { flood: 1.25, tint: '#fff0dc', far: 0 }], ['mosque', 74, 176, 17, -26, -.45, { flood: .6, tint: '#ffd9a4', glow: .3, far: .1 }]]);
  s.add(taper([[-128, 0, -20], [-128, 40, -20], [-128, 76, -20], [-128, 88, -20]], [6.4, 4.2, 4.0, 6.6], { seg: 30, rad: 18 }), '#e6d9be').add(cyl(.4, .8, 24, 8), '#d6cfc0', [-128, 100, -20]); for (let j = 0; j < 22; j++) for (let i = 0; i < 8; i++) { const a = i * .785 + (j % 2) * .39; gl.add(sph(.55, 5, 4), '#c77dff', [-128 + Math.sin(a) * 5.4, 4 + j * 3.6, -20 + Math.cos(a) * 5.4]); }
  for (const [x, z, h] of [[-206, -20, 46], [-176, 6, 38], [-262, 0, 50], [262, 10, 44]]) { s.add(cyl(2, 2.6, h * .6, 12), '#e0c79d', [x, h * .3, z]).add(cyl(3, 2.6, 1.6, 14), '#f0dcb4', [x, h * .61, z]).add(cyl(1.5, 1.8, h * .25, 12), '#e0c79d', [x, h * .74, z]).add(sph(2, 14, 10), '#4f9a94', [x, h * .9, z], [0, 0, 0], [1, 1.5, 1]); gl.add(tor(2.9, .25, 6, 18).rotateX(1.57), '#8effc0', [x, h * .64, z]); }
  G.add(s.mesh(far({ emissive: '#6b3d1c', emissiveIntensity: .42, roughness: 1 }), { cast: false, receive: false }), gl.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), { cast: false, receive: false }));
  return { town: 'cairo', houses: [{ cx: 0, gy: 5.7 }, { cx: 1.8, gy: 5.9 }, { cx: 0, gy: 6.4 }], chimney: ['#d9a870', '#f0dcb4'], kinds: [0], tower: done(T, { r: 4.3, h: 25 }), backdrop: G, ground: tile(street('#b8935f', ['#a5814f', '#d0ad78', '#8f6e44'], '#75614a', '#d8c49a'), q => { pool(q, 90, 474, 130, 'rgba(255,170,80,.8)'); pool(q, 280, 474, 80, 'rgba(120,255,190,.25)'); }), beyond: { color: '#a87c4c', roughness: 1, metalness: 0 } };
}

function newYork(C) {
  const T = kit(); const tier = (w, d, y0, h, n, m) => { T.b.add(box(w, h, d, .06), '#a99a86', [0, y0 + h / 2, 0]).add(box(w + .3, .4, d + .3, .04), '#cbbba2', [0, y0 + h, 0]).add(box(w + .1, .2, d + .1, .08), '#eef4ff', [0, y0 + h + .25, 0]); for (let i = 0; i <= n; i++) T.b.add(box(.3, h, .3, .03), '#c2b299', [-w / 2 + i * w / n, y0 + h / 2, d / 2 + .06]); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) T.g.add(box(w / n - .7, h / m - .8, .06, .01), '#ffffff', [-w / 2 + (i + .5) * w / n, y0 + (j + .5) * h / m, d / 2 + .04]); }; tier(9.4, 8.8, 0, 11, 5, 5); tier(7.2, 7, 11, 8, 4, 4); tier(4.8, 4.8, 19, 6, 3, 3); T.b.add(cone(1.9, 4, 8), '#5f8a7e', [0, 27.2, 0]).add(cyl(.07, .12, 4, 6), '#d9dde2', [0, 30.6, 0]);
  // Midtown and downtown
  const G = new THREE.Group(), s = new Batch(), b = { lit: .5, flood: .2, tint: '#a9b8e8' }; hills(G, C, '#26345a', 22, -250, .6, 3); mound(s, '#dfe8f6', 40, -70, 620, 3, 130); mound(s, '#8f9cb8', -168, 34, 74, 3, 60); G.add(s.mesh(far({ emissive: '#1a2444', emissiveIntensity: .7 }), { cast: false, receive: false }));
  place(G, C, [['empire', 100, -34, 2, -34, .3, { lit: .35, flood: .55, tint: '#ffe2bd', glow: .8, far: .05 }], ['chrysler', 88, 62, 2, -44, -.35, { lit: .3, flood: .65, tint: '#e6ecff', far: .08 }], ['liberty', 66, -168, 1, 34, .5, { flood: .85, tint: '#d8fff0', glow: 1.2, far: .05 }],
    ['manhattan', 74, 14, 2, -92, .3, { ...b, far: .2 }], ['manhattan', 66, 128, 2, -62, 1.9, { ...b, far: .14 }], ['manhattan', 60, -104, 2, -84, 3.3, { ...b, far: .2 }], ...(LITE ? [] : [['manhattan', 54, 204, 2, -78, 4.9, { ...b, far: .24 }], ['manhattan', 48, 276, 2, -80, .4, { ...b, far: .3 }], ['manhattan', 46, -186, 2, -100, 1.6, { ...b, far: .32 }]])]);
  return { town: 'newyork', houses: [{ cx: -1.8, gy: 6.7 }, { cx: 1.8, gy: 6.7 }, { cx: -1.6, gy: 6.7 }], chimney: ['#a8563f', '#c9b8a6', true], kinds: [1], tower: done(T, { r: 4.5, h: 27 }), backdrop: G, ground: tile(street('#dfe8f6', ['#c7d4ea', '#ffffff', '#b8c8e4'], '#4a5263', '#e8c65a'), q => { pool(q, 60, 474, 120, 'rgba(255,200,130,.6)'); pool(q, 230, 474, 90, 'rgba(255,190,110,.4)'); }), beyond: { color: '#152a48', roughness: .25, metalness: .3 } };
}

// rows: how many streets long. goal: share of the waiting houses needed to fly on. gap: how often there's an extra street to breathe.
// grumbles: share of chimneys guarded. speed: metres a second at the start and end
export const CITIES = [
  { name: 'Sydney', build: sydney, rows: 32, goal: .5, speed: [9, 10], gap: .5, grumbles: .1, hello: 'Midsummer, 24 degrees. Santa’s coat stays on.', top: '#071a3f', low: '#2f5d86', glow: '#c9764a', fog: '#2a4d74', hemi: ['#a9c8f4', '#6b6a55', 1.7], moon: '#dfe9ff', snow: false },
  { name: 'Cairo', build: cairo, rows: 36, goal: .6, speed: [10, 11.5], gap: .35, grumbles: .22, hello: 'Mind the washing lines.', top: '#170f3a', low: '#7a4f6a', glow: '#e8955a', fog: '#6a4862', hemi: ['#d9c0f0', '#8a6a44', 1.65], moon: '#ffe2b8', snow: false },
  { name: 'New York', build: newYork, rows: 40, goal: .7, speed: [11, 13], gap: .2, grumbles: .34, hello: 'Every chimney has a Grumble with an attitude.', top: '#0a1230', low: '#3d4c78', glow: '#c97a5a', fog: '#38466e', hemi: ['#b4c8f0', '#6a7494', 1.75], moon: '#e6eeff', snow: true },
];
