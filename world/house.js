// Santa's log house, outside and in. Front wall on z = 0 facing +z; the room runs back to z = -10.4.
import { THREE, rnd, pick, clamp, lerp, canvas, tex, mat, box, sph, cyl, cone, tor, prism, taper, Batch, halos, blob, gift, C, BULBS, softTex } from './kit.js';
import { Boughs, uvs } from './real.js';

const W = 6.5, D = 10.4, H = 3.4, RIDGE = 7.5, LOGS = ['#9a6238', '#a86d40', '#8f5933', '#a3683b'];
const DISPLAY = '"Sansita Swashed"';
export const STATIONS = {
  pictionary: { pos: [-3.95, 0, -6.5], ry: .68, name: 'Pictionary', href: '/games/pictionary' },
  jeopardy: { pos: [3.95, 0, -6.5], ry: -.68, name: 'Jeopardy', href: '/games/jeopardy' },
};
for (const s of Object.values(STATIONS)) { const n = [Math.sin(s.ry), Math.cos(s.ry)]; s.n = n; s.spot = [s.pos[0] + n[0] * 1.75, s.pos[2] + n[1] * 1.75]; s.back = [s.pos[0] + n[0] * 3.6, s.pos[2] + n[1] * 3.6]; }

function sign(text, w, h) {
  const c = canvas(1024, 256, (g) => {
    g.fillStyle = '#8c1a26'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#e8b04a'; g.lineWidth = 10; g.strokeRect(26, 26, 972, 204);
    g.fillStyle = '#fff1d6'; g.font = `800 150px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, 138, 900);
  });
  const t = tex(c); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .35, roughness: .7 }));
}

/* ---------- the easel: a canvas that sketches itself ---------- */
function sketcher() {
  const c = document.createElement('canvas'); c.width = 768; c.height = 576; const g = c.getContext('2d'), t = tex(c);
  const circ = (x, y, r, ry = r, a0 = 0, a1 = 6.4) => Array.from({ length: 26 }, (_, i) => { const a = lerp(a0, a1, i / 25); return [x + Math.cos(a) * r, y + Math.sin(a) * ry]; });
  const R = '#c1202f', N = '#22335c', P = '#1d6a4b', O = '#e07b24', B = '#7a4a2c', Y = '#dda02e';
  const D = [
    [[N, circ(384, 430, 105, 95)], [N, circ(384, 270, 78, 70)], [N, circ(384, 155, 54, 50)], [N, [[320, 118], [448, 112]]], [N, [[345, 116], [342, 48], [424, 44], [428, 112]]], [O, [[388, 158], [450, 170], [388, 176]]], [N, circ(364, 145, 3)], [N, circ(402, 143, 3)], [R, [[328, 205], [380, 222], [442, 200]]], [R, [[424, 208], [446, 268], [470, 262]]], [B, [[308, 262], [220, 205], [196, 215]]], [B, [[220, 205], [212, 176]]], [B, [[460, 258], [548, 200], [574, 212]]], [N, circ(384, 260, 4)], [N, circ(384, 295, 4)]],
    [[P, [[384, 80], [310, 190], [352, 184], [268, 300], [328, 292], [220, 430], [548, 430], [440, 292], [500, 300], [416, 184], [458, 190], [384, 80]]], [B, [[356, 432], [356, 500], [412, 500], [412, 432]]], [Y, [[384, 28], [396, 62], [430, 62], [402, 82], [414, 116], [384, 94], [354, 116], [366, 82], [338, 62], [372, 62], [384, 28]]], [R, circ(350, 250, 12)], [Y, circ(420, 270, 12)], [N, circ(330, 370, 13)], [R, circ(400, 380, 13)], [Y, circ(460, 395, 12)], [R, [[318, 215], [380, 235], [446, 205]]], [Y, [[270, 335], [380, 350], [490, 320]]]],
    [[R, [[230, 250], [538, 250], [538, 500], [230, 500], [230, 250]]], [R, [[210, 190], [558, 190], [558, 250], [210, 250], [210, 190]]], [Y, [[360, 192], [360, 498]]], [Y, [[408, 192], [408, 498]]], [P, circ(325, 140, 62, 40)], [P, circ(443, 140, 62, 40)], [P, circ(384, 168, 18)], [N, [[555, 380], [640, 350], [650, 400], [562, 425]]]],
    [[B, circ(384, 300, 100, 125)], [B, [[320, 200], [270, 120], [210, 100]]], [B, [[270, 120], [282, 58]]], [B, [[245, 112], [200, 50]]], [B, [[448, 200], [498, 120], [560, 100]]], [B, [[498, 120], [486, 58]]], [B, [[523, 112], [570, 50]]], [B, [[292, 240], [225, 215], [240, 268], [288, 272]]], [B, [[476, 240], [543, 215], [528, 268], [480, 272]]], [N, circ(345, 275, 9, 14)], [N, circ(423, 275, 9, 14)], [R, circ(384, 355, 34, 28)], [R, circ(384, 355, 22, 17)], [R, circ(384, 355, 10, 8)], [N, [[350, 398], [384, 412], [418, 396]]], [R, [[300, 420], [384, 462], [470, 418]]], [Y, circ(384, 482, 18)]],
  ].map(d => d.map(([col, pts]) => { let L = 0; const seg = pts.map((p, i) => i ? (L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0); return { col, pts, seg, L }; }));
  let k = 0, start = 0, last = -1; const total = d => d.reduce((a, s) => a + s.L + 60, 0);
  return { t, tick(time) {
    if (time - last < .06) return; last = time; const d = D[k], len = (time - start) * 520; if (len > total(d) + 1900) { k = (k + 1) % D.length; start = time; }
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 768, 576); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 11; let left = len;
    for (const s of d) { if (left <= 0) break; g.strokeStyle = s.col; g.beginPath(); g.moveTo(...s.pts[0]); for (let i = 1; i < s.pts.length; i++) { if (s.seg[i] <= left) g.lineTo(...s.pts[i]); else { const f = clamp((left - s.seg[i - 1]) / (s.seg[i] - s.seg[i - 1])); g.lineTo(lerp(s.pts[i - 1][0], s.pts[i][0], f), lerp(s.pts[i - 1][1], s.pts[i][1], f)); break; } } g.stroke(); left -= s.L + 60; }
    t.needsUpdate = true;
  } };
}
/* ---------- the board: tiles that wink ---------- */
function winkingBoard() {
  const c = document.createElement('canvas'); c.width = 1152; c.height = 768; const g = c.getContext('2d'), t = tex(c), cats = ['Movies', 'Carols', 'Traditions', 'Treats', 'Reindeer', 'Winter']; let last = -9;
  return { t, tick(time) {
    if (time - last < .55) return; last = time; g.fillStyle = '#0a1732'; g.fillRect(0, 0, 1152, 768); const cw = 192, ch = 128, hot = Math.floor(Math.random() * 30), hot2 = Math.floor(Math.random() * 30); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 6; i++) { g.fillStyle = '#8c1a26'; g.fillRect(i * cw + 5, 5, cw - 10, ch - 10); g.fillStyle = '#fff1d6'; g.font = `700 32px ${DISPLAY}`; g.fillText(cats[i], i * cw + cw / 2, ch / 2, cw - 24); }
    for (let i = 0; i < 30; i++) { const x = i % 6 * cw, y = (Math.floor(i / 6) + 1) * ch, on = i === hot || i === hot2; g.fillStyle = on ? '#ffcf5a' : '#1d3f80'; g.fillRect(x + 5, y + 5, cw - 10, ch - 10); g.fillStyle = on ? '#12264d' : '#ffcf5a'; g.font = `800 62px ${DISPLAY}`; g.fillText((Math.floor(i / 6) + 1) * 100, x + cw / 2, y + ch / 2 + 4); }
    t.needsUpdate = true;
  } };
}

export function buildHouse(scene, takeoff) {
  const felt = new Batch(), wood = new Batch(), snow = new Batch(), shiny = new Batch(), glow = new Batch(), stone = new Batch(), green = new Boughs(), hal = [], halIn = [], up = new THREE.Vector3(0, 1, 0);

  /* ---------- log walls ---------- */
  const R = .215, STEP = .378, holes = [[-.98, .98, 0, 2.55], [-4.85, -2.95, 1.05, 2.6], [2.95, 4.85, 1.05, 2.6]];
  const logX = (y, z, half, cuts) => { let segs = [[-half, half]]; for (const [a, b, lo, hi] of cuts) if (y > lo - .06 && y < hi + .02) segs = segs.flatMap(([p, q]) => (b <= p || a >= q) ? [[p, q]] : [[p, a], [b, q]].filter(([m, n]) => n - m > .05)); for (const [p, q] of segs) wood.add(uvs(cyl(R + rnd(-.008, .008), R + rnd(-.008, .008), q - p, 16), 1, (q - p) / 1.35), pick(LOGS), [(p + q) / 2, y, z], [0, 0, Math.PI / 2]); };
  for (let i = 0; i < 18; i++) { const y = .19 + i * STEP, half = y < H ? W + .35 : W * (1 - (y - H) / (RIDGE - H)) + .1; if (half < .3) break; logX(y, 0, half, holes); logX(y, -D, half, []); if (y < H) for (const s of [-1, 1]) wood.add(uvs(cyl(R, R, D + .8, 16), 1, D / 1.35), pick(LOGS), [s * W, y + STEP / 2 - .19 + .19, -D / 2], [Math.PI / 2, 0, 0]); }
  // dark chinking behind the logs so no night shows through
  const chink = '#5b3a24'; for (const s of [-1, 1]) wood.add(box(.12, H + .3, D, .01), chink, [s * W, H / 2, -D / 2]);
  wood.add(box(W * 2, H, .1, .01), chink, [0, H / 2, -D]).add(prism(W * 2, RIDGE - H, .1), chink, [0, H - .02, -D]).add(prism(W * 2, RIDGE - H, .1), chink, [0, H - .02, 0]);
  wood.add(box(W * 2, H - 2.6, .1, .01), chink, [0, (H + 2.6) / 2, 0]); for (const s of [-1, 1]) wood.add(box(1.97, 2.6, .1, .01), chink, [s * 1.965, 1.3, 0]).add(box(1.65, 2.6, .1, .01), chink, [s * 5.675, 1.3, 0]).add(box(1.9, 1.05, .1, .01), chink, [s * 3.9, .525, 0]);

  /* ---------- floor, roof ---------- */
  const planks = canvas(1024, 1024, (g) => { for (let r = 0; r < 12; r++) { let x = -rnd(200); while (x < 1024) { const w = rnd(260, 460), v = rnd(-14, 14); g.fillStyle = `rgb(${142 + v},${90 + v * .8},${54 + v * .6})`; g.fillRect(x, r * 85.4, w, 86); for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(50,24,8,${rnd(.04, .18)})`; g.lineWidth = rnd(.6, 2.4); const y = r * 85.4 + rnd(85); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * .3, y + rnd(-6, 6), x + w * .6, y + rnd(-6, 6), x + w, y); g.stroke(); } g.fillStyle = 'rgba(30,14,5,.75)'; g.fillRect(x, r * 85.4, 3, 86); x += w; } g.fillStyle = 'rgba(30,14,5,.75)'; g.fillRect(0, r * 85.4, 1024, 3); } });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W * 2 + .2, .2, D + .3), new THREE.MeshStandardMaterial({ map: tex(planks, 1.6, 1.4), roughness: .62 })); floor.position.set(0, -.1, -D / 2); floor.receiveShadow = true; scene.add(floor);
  const ang = Math.atan2(RIDGE - H, W), L = 8.75, len = D + 2.5, zc = -D / 2;
  for (const s of [-1, 1]) {
    const cx = s * Math.cos(ang) * L / 2, cy = RIDGE + .12 - Math.sin(ang) * L / 2, nx = s * Math.sin(ang), ny = Math.cos(ang);
    wood.add(box(L, .16, len, .03), '#7a4c2c', [cx, cy, zc], [0, 0, -s * ang]); snow.add(box(L + .1, .42, len + .25, .2), C.snow, [cx + nx * .27, cy + ny * .27, zc], [0, 0, -s * ang]);
    wood.add(box(L, .34, .14, .04), '#8c1a26', [cx, cy + .02, zc + len / 2 + .02], [0, 0, -s * ang]);
    for (let i = 1; i < 6; i++) wood.add(box(L - .4, .16, .18, .03), '#6b4128', [cx - nx * .14, cy - ny * .14, -D + i * D / 6], [0, 0, -s * ang]);
    // bulbs along the front edge, icicles under it and along the eaves
    for (let i = 0; i < 15; i++) { const u = (i + .6) / 15 * L, x = s * Math.cos(ang) * u, y = RIDGE + .0 - Math.sin(ang) * u, c = BULBS[i % 5]; glow.add(sph(.075, 10, 8), c, [x, y, zc + len / 2 + .16]); hal.push([x, y, zc + len / 2 + .2, .75, c]); }
    for (let i = 0; i < 24; i++) { const u = rnd(.05, .98) * L, x = s * Math.cos(ang) * u, y = RIDGE - .12 - Math.sin(ang) * u, h = rnd(.12, .5); shiny.add(cone(.035, h, 6), C.ice, [x, y - h / 2, zc + len / 2 - .02], [Math.PI, 0, 0]); }
    const ex = s * Math.cos(ang) * L, ey = RIDGE - Math.sin(ang) * L; for (let i = 0; i < 26; i++) { const h = rnd(.12, .55); shiny.add(cone(.04, h, 6), C.ice, [ex, ey - h / 2, 1 - rnd(len)], [Math.PI, 0, 0]); }
  }
  for (const z of [-2.7, -5.4, -8.1]) { wood.add(uvs(cyl(.15, .15, W * 2, 14), 1, 9), '#7a4c2c', [0, H + .05, z], [0, 0, Math.PI / 2]).add(cyl(.11, .11, RIDGE - H - .4, 8), '#7a4c2c', [0, (RIDGE + H) / 2 - .1, z]); }

  /* ---------- front: windows, door frame, attic light, porch ---------- */
  for (const s of [-1, 1]) {
    const x = s * 3.9; for (const z of [.2, -.2]) { wood.add(box(2.15, .16, .14, .03), C.cream, [x, 2.65, z]).add(box(2.15, .16, .14, .03), C.cream, [x, 1.02, z]).add(box(.14, 1.7, .14, .03), C.cream, [x - 1, 1.83, z]).add(box(.14, 1.7, .14, .03), C.cream, [x + 1, 1.83, z]); }
    wood.add(box(.07, 1.55, .1, .01), C.cream, [x, 1.83, .04]).add(box(1.9, .07, .1, .01), C.cream, [x, 1.83, .04]); snow.add(box(2.3, .16, .4, .08), C.snow, [x, 1.14, .32]); wood.add(box(2.3, .3, .34, .04), '#8c1a26', [x, .82, .36]);
    green.garland(Array.from({ length: 15 }, (_, i) => [x - 1.05 + i * .15, .99, .44]), .26, 5); for (let i = 0; i < 6; i++) shiny.add(sph(.05, 8, 6), C.red, [x - .85 + i * .34, 1.1, .54]);
    for (const k of [-1, 1]) wood.add(box(.52, 1.75, .08, .03), C.pine, [x + k * 1.36, 1.83, .24]);
    const pane = canvas(256, 256, (g) => { const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, '#ffd98c'); r.addColorStop(1, '#f59a3c'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(140,60,20,.35)'; g.fillRect(0, 0, 40, 256); g.fillRect(216, 0, 40, 256); g.fillStyle = 'rgba(255,255,255,.75)'; for (const [a, b] of [[0, 256], [256, 256], [128, 256]]) { g.beginPath(); g.ellipse(a, b, 60, 26, 0, 0, 7); g.fill(); } });
    const out = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.6), new THREE.MeshBasicMaterial({ map: tex(pane) })); out.position.set(x, 1.83, .01); scene.add(out);
    const nightC = canvas(256, 256, (g) => { const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, '#0c1a42'); r.addColorStop(1, '#3a5a94'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${rnd(.2, .9)})`; g.beginPath(); g.arc(rnd(256), rnd(256), rnd(.8, 2.6), 0, 7); g.fill(); } g.fillStyle = '#e8f0ff'; g.beginPath(); g.ellipse(60, 262, 120, 34, 0, 0, 7); g.ellipse(210, 264, 100, 28, 0, 0, 7); g.fill(); });
    const inn = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.6), new THREE.MeshBasicMaterial({ map: tex(nightC) })); inn.position.set(x, 1.83, -.01); inn.rotation.y = Math.PI; scene.add(inn);
    hal.push([x, 1.83, .8, 5.5, '#8a5220']);
    felt.add(cyl(.28, .2, .45, 14), '#a8453c', [s * 1.55, .23, .75]); green.tree(s * 1.55, .35, .75, 1.35, .42, 9, 10); felt.add(cone(.2, 1, 9), '#0d211a', [s * 1.55, .95, .75]);
    for (let i = 0; i < 12; i++) { const a = i * 2.4, t = i / 12, r = .38 * (1 - t) + .06; const p = [s * 1.55 + Math.cos(a) * r, .55 + t * .95, .75 + Math.sin(a) * r]; glow.add(sph(.03, 6, 5), '#ffd98c', p); hal.push([...p, .35, '#d9963e']); }
  }
  glow.add(cyl(.42, .42, .05, 24), '#ffbe5c', [0, 4.75, .22], [Math.PI / 2, 0, 0]); wood.add(tor(.46, .07, 8, 26), C.cream, [0, 4.75, .24]).add(box(.86, .05, .06, .01), C.cream, [0, 4.75, .27]).add(box(.05, .86, .06, .01), C.cream, [0, 4.75, .27]); hal.push([0, 4.75, .5, 3, '#8a5220']);
  for (const s of [-1, 1]) wood.add(box(.2, 2.65, .6, .03), C.cream, [s * 1.05, 1.32, 0]); wood.add(box(2.3, .2, .6, .03), C.cream, [0, 2.65, 0]);
  wood.add(box(3.2, .12, 1.25, .03), '#7a4c2c', [0, .0, .85]); felt.add(box(1.5, .04, .75, .02), C.deep, [0, .075, .85]); snow.add(box(1.0, .16, 1.2, .08), C.snow, [-2.1, .02, .9]).add(box(1.0, .2, 1.2, .1), C.snow, [2.1, .02, .9]);
  for (const s of [-1, 1]) { shiny.add(box(.06, .06, .3, .02), '#20352f', [s * 1.42, 2.45, .3]).add(cone(.16, .15, 6), '#20352f', [s * 1.42, 2.4, .5]); glow.add(cyl(.1, .07, .22, 6), '#ffd27a', [s * 1.42, 2.22, .5]); hal.push([s * 1.42, 2.22, .52, 1.9, '#d9963e']); }
  const name = sign('Santa’s House', 2.3, .575); name.position.set(0, 3.2, .3); scene.add(name); wood.add(box(2.42, .69, .1, .03), '#6b4128', [0, 3.2, .23]); snow.add(box(2.5, .14, .24, .07), C.snow, [0, 3.58, .28]);

  /* ---------- the door ---------- */
  const door = new THREE.Group(); door.position.set(-.95, 0, 0); { const w = new Batch(), f = new Batch(), s = new Batch();
    for (let i = 0; i < 6; i++) w.add(box(.312, 2.5, .1, .025), i % 2 ? '#b3222f' : '#a81d2a', [.16 + i * .315, 1.29, 0]); for (const y of [.45, 2.1]) for (const z of [-.06, .06]) w.add(box(1.8, .16, .05, .02), '#7d1420', [.95, y, z]);
    s.add(sph(.065), C.gold, [1.72, 1.2, .12]).add(sph(.065), C.gold, [1.72, 1.2, -.12]).add(box(.12, .3, .16, .03), C.gold, [1.72, 1.2, 0]);
    const wr = new Boughs(); wr.garland(Array.from({ length: 31 }, (_, i) => [.95 + Math.cos(i / 30 * 6.283) * .36, 1.65 + Math.sin(i / 30 * 6.283) * .36, .12]), .2, 6); door.add(wr.mesh(undefined, false)); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .2; s.add(sph(.042, 8, 6), i % 3 ? C.red : C.gold, [.95 + Math.cos(a) * .36, 1.65 + Math.sin(a) * .36, .22]); }
    for (const k of [-1, 1]) f.add(taper([[.95, 1.3, .24], [.95 + k * .16, 1.4, .27], [.95 + k * .22, 1.26, .25], [.95, 1.28, .24]], [.03, .05, .05, .03], { seg: 14, rad: 6 }), C.red).add(taper([[.95, 1.28, .24], [.95 + k * .1, 1.08, .22]], [.035, .045], { seg: 5, rad: 6 }), C.red);
    door.add(w.mesh(mat.wood, { cast: false }), f.mesh(mat.felt, { cast: false }), s.mesh(mat.shiny, { cast: false })); } scene.add(door);

  /* ---------- the hearth ---------- */
  const fz = -D + .75, STONE = ['#8d8a88', '#7d7a7c', '#9b9590', '#86807a', '#a39c92'];
  const stones = (x0, x1, y0, y1, z, d) => { for (let y = y0; y < y1 - .05; y += .31) { let x = x0 + (Math.round(y / .31) % 2 ? 0 : -.18); while (x < x1 - .04) { const w = rnd(.34, .6), a = Math.max(x, x0), b = Math.min(x + w, x1); if (x1 - b < .16) { stone.add(box(x1 - a - .02, .29, d, .06), pick(STONE), [(a + x1) / 2, y + .155, z]); break; } if (b - a > .08) stone.add(box(b - a - .02, .29, d + rnd(-.06, .06), .06), pick(STONE), [(a + b) / 2, y + .155, z]); x += w; } } };
  stones(-1.75, -.95, 0, 1.55, fz, .9); stones(.95, 1.75, 0, 1.55, fz, .9); stones(-1.75, 1.75, 1.24, 1.86, fz, .9); stones(-1.25, 1.25, 2.02, 6.3, fz - .15, .6);
  wood.add(box(4, .17, 1.15, .04), '#6b4128', [0, 1.94, fz + .06]); stone.add(box(1.95, 1.3, .1, .01), '#1e1512', [0, .65, fz - .38]).add(box(4.1, .1, .8, .04), '#7d7a7c', [0, .05, fz + .75]);
  for (const [x, y, r] of [[-.18, .16, .3], [.2, .16, -.25], [0, .32, .05]]) wood.add(cyl(.1, .1, 1.1, 9), '#4a2b18', [x * .5, y, fz + .05], [r, .3 * r, Math.PI / 2]); glow.add(box(1.0, .06, .4, .03), '#ff7a1f', [0, .09, fz + .02]);
  ['#b81f2d', '#1d5a43', '#b81f2d', '#1d5a43'].forEach((c, i) => { const x = -1.35 + i * .9, z = fz + .66; felt.add(taper([[x, 1.86, z], [x, 1.58, z], [x, 1.38, z + .02], [x + .1, 1.27, z + .04], [x + .24, 1.25, z + .05]], [.095, .1, .1, .09, .06], { seg: 16, rad: 10 }), c).add(tor(.1, .05, 8, 16), C.cream, [x, 1.84, z], [Math.PI / 2, 0, 0]).add(sph(.07, 8, 6), C.cream, [x + .24, 1.25, z + .05]); });
  green.garland(Array.from({ length: 30 }, (_, i) => [-1.95 + i * .134, 2.07, fz + .42]), .24, 6); for (let i = 0; i < 22; i++) { const x = -1.9 + i * .18; if (i % 3 === 1) { const c = BULBS[i % 5]; glow.add(sph(.04, 8, 6), c, [x, 2.13, fz + .54]); halIn.push([x, 2.13, fz + .56, .45, c]); } }
  for (const x of [-1.65, 1.65]) { shiny.add(cyl(.05, .05, .4, 10), C.cream, [x, 2.32, fz + .05]).add(cyl(.12, .14, .05, 14), C.gold, [x, 2.05, fz + .05]); glow.add(sph(.035, 8, 8), '#ffd27a', [x, 2.58, fz + .05], [0, 0, 0], [1, 1.9, 1]); halIn.push([x, 2.58, fz + .06, 1.1, '#d98a30']); }
  // a portrait of Mrs. Claus's favourite view: the pole at night
  { const c = canvas(320, 256, (g) => { const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, '#14264f'); r.addColorStop(1, '#4f79ad'); g.fillStyle = r; g.fillRect(0, 0, 320, 256); g.strokeStyle = 'rgba(110,230,170,.5)'; g.lineWidth = 16; g.beginPath(); g.moveTo(0, 80); g.bezierCurveTo(90, 20, 180, 120, 320, 50); g.stroke(); g.fillStyle = '#eef4ff'; g.beginPath(); g.moveTo(0, 200); g.bezierCurveTo(90, 160, 200, 220, 320, 180); g.lineTo(320, 256); g.lineTo(0, 256); g.fill(); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#fff' : '#c1202f'; g.fillRect(152, 90 + i * 16, 14, 16); } g.fillStyle = '#e8b04a'; g.beginPath(); g.arc(159, 82, 13, 0, 7); g.fill(); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.08), new THREE.MeshStandardMaterial({ map: tex(c), roughness: .8 })); m.position.set(0, 3.15, fz + .23); scene.add(m); shiny.add(box(1.55, 1.28, .08, .03), C.gold, [0, 3.15, fz + .18]); }
  const flame = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: `varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 u; uniform float t; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float x=(u.x-.5)*2.; float k=n(vec2(u.x*5.,u.y*3.-t*2.4))*.6+n(vec2(u.x*11.,u.y*6.-t*4.))*.4; float s=(1.-u.y)*1.15-abs(x)*(.75+u.y)-.45+k*.75; float a=smoothstep(.12,.5,s)*smoothstep(0.,.06,u.y); vec3 c=mix(vec3(1.,.18,.02),vec3(1.,.72,.22),smoothstep(.25,.85,s)); gl_FragColor=vec4(c*1.3,a);
        #include <colorspace_fragment>
      }` });
  for (const [z, w, h] of [[-.08, 1.35, 1.1], [.1, 1, .8]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flame); m.position.set(z, .1 + h / 2, fz + z); m.renderOrder = 3; scene.add(m); }
  halIn.push([0, .6, fz + .3, 5, '#a8480f']);
  // chimney and its smoke
  stone.add(box(1.1, 3, .9, .05), '#7d7a7c', [0, 7.9, -D + .5]); for (let i = 0; i < 10; i++) stone.add(box(.4, .24, .1, .04), pick(STONE), [rnd(-.35, .35), 7.4 + i * .19, -D + .98]); snow.add(box(1.35, .28, 1.15, .12), C.snow, [0, 9.45, -D + .5]);
  const smoke = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0x8b9cc0, transparent: true, depthWrite: false, opacity: 0 })); m.userData.p = i / 12; scene.add(m); return m; });

  /* ---------- the room ---------- */
  const rug = canvas(1024, 1024, (g) => { g.translate(512, 512); const ring = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }; ring(510, '#fff1d6'); ring(480, '#8c1a26'); ring(392, '#fff1d6'); ring(374, '#1d5a43'); ring(262, '#fff1d6'); ring(246, '#a81d2a');
    const px = (n, r, s, cells, col) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * 6.283); g.translate(0, -r); for (const [x, y] of cells) g.fillRect(x * s - s / 2, y * s - s / 2, s + .5, s + .5); g.restore(); } };
    const flake = []; for (let k = -3; k <= 3; k++) flake.push([k, 0], [0, k]); flake.push([1, 1], [-1, 1], [1, -1], [-1, -1], [2, 2], [-2, 2], [2, -2], [-2, -2], [3, 1], [3, -1], [-3, 1], [-3, -1], [1, 3], [-1, 3], [1, -3], [-1, -3]);
    px(16, 437, 9, flake, '#fff1d6'); const treeC = []; for (let y = -3; y <= 2; y++) for (let x = -Math.floor((y + 3) / 1.6); x <= Math.floor((y + 3) / 1.6); x++) treeC.push([x, y]); treeC.push([0, 3]); px(12, 318, 12, treeC, '#fff1d6'); px(8, 160, 13, flake, '#fff1d6'); px(1, 0, 16, flake, '#e8b04a');
    g.globalAlpha = .13; for (let r = 4; r < 510; r += 7) { g.strokeStyle = r % 2 ? '#000' : '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } });
  const rm = new THREE.Mesh(new THREE.CircleGeometry(2.35, 56), new THREE.MeshStandardMaterial({ map: tex(rug), roughness: 1, transparent: true })); rm.rotation.x = -Math.PI / 2; rm.position.set(0, .015, -4.9); rm.receiveShadow = true; scene.add(rm);

  // garlands and bulbs swagged from the beams
  const swags = [-2.7, -5.4, -8.1].map(() => []); for (const z of [-2.7, -5.4, -8.1]) for (let k = 0; k < 4; k++) for (let i = 0; i < 13; i++) { const swag = swags[Math.round(-z / 2.7) - 1]; const u = i / 13, x = -W + .3 + (k + u) * (W * 2 - .6) / 4, y = H - .06 - Math.sin(u * Math.PI) * .42; swag.push([x, y, z]); if (i % 3 === 1) { const c = BULBS[(i + k) % 5]; glow.add(sph(.042, 8, 6), c, [x, y - .09, z + .05]); halIn.push([x, y - .09, z + .08, .5, c]); } }
  for (const w of swags) green.garland(w.flatMap((p, i) => i ? [p, p.map((v, k) => (v + w[i - 1][k]) / 2)] : [p]), .25, 6);
  // the wagon-wheel lamp
  shiny.add(tor(.66, .05, 8, 34), '#3a2417', [0, 3.3, -4.6], [Math.PI / 2, 0, 0]).add(cyl(.02, .02, 2.2, 6), '#3a2417', [0, 4.45, -4.6]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, x = Math.cos(a) * .66, z = -4.6 + Math.sin(a) * .66; shiny.add(cyl(.035, .035, .2, 8), C.cream, [x, 3.43, z]).add(taper([[x, 3.3, z], [x * .4, 3.85, -4.6 + (z + 4.6) * .4], [0, 4.35, -4.6]], [.012, .012], { seg: 6, rad: 4 }), '#3a2417'); glow.add(sph(.035, 8, 8), '#ffd98c', [x, 3.58, z], [0, 0, 0], [1, 1.8, 1]); halIn.push([x, 3.58, z, 1, '#c98436']); }

  // the tree in the corner
  const tx = -4.7, tz = -8.8; wood.add(cyl(.12, .15, .5, 10), C.bark, [tx, .25, tz]); felt.add(cyl(.42, .34, .36, 16), '#8c1a26', [tx, .18, tz]);
  green.tree(tx, .35, tz, 3.35, 1.42, 17, 19); felt.add(cone(.62, 2.9, 12), '#0c1f18', [tx, 1.95, tz]);
  for (let i = 0; i < 62; i++) { const t = (i + .5) / 62, a = i * 2.4, r = (1 - t) * 1.3 + .13, p = [tx + Math.cos(a) * r, .72 + t * 2.75, tz + Math.sin(a) * r]; if (i % 2) { const c = BULBS[i % 5]; glow.add(sph(.042, 8, 6), c, p); halIn.push([...p, .5, c]); } else shiny.add(sph(.085, 12, 10), pick([C.red, C.gold, '#d8dfe8', '#3a6fb0']), p); }
  { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? .1 : .25; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } glow.add(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }), '#ffd55e', [tx, 3.82, tz], [0, .4, 0]); halIn.push([tx, 3.82, tz + .1, 2, '#c98a2c']); }
  for (const [x, z, w, h, d, r, a, b] of [[-3.5, -8.5, .6, .4, .5, .3, C.red, C.cream], [-3.95, -7.75, .45, .55, .45, -.4, '#2f5f9e', C.gold], [-5.4, -7.6, .55, .35, .55, .2, C.cream, C.red], [-5.6, -8.4, .4, .7, .4, 0, C.pine, C.gold], [-2.75, -9.2, .45, .6, .4, .1, '#e0923a', C.cream]]) gift(felt, shiny, x, 0, z, w, h, d, r, a, b);

  // the flight plan, with a live clock, over a desk with a globe and cookies
  const fp = document.createElement('canvas'); fp.width = 640; fp.height = 560; const fg = fp.getContext('2d'), ft = tex(fp); let fpLast = '';
  const plan = () => { const s = takeoff().board; if (s === fpLast) return; fpLast = s; fg.fillStyle = '#1f3a33'; fg.fillRect(0, 0, 640, 560); for (let i = 0; i < 30; i++) { fg.fillStyle = 'rgba(255,255,255,.022)'; fg.fillRect((i * 137) % 640, (i * 211) % 560, 170, 34); } fg.textBaseline = 'middle'; fg.textAlign = 'center'; fg.fillStyle = '#ffdf8e'; fg.font = `700 62px ${DISPLAY}`; fg.fillText('Flight plan', 320, 58); fg.textAlign = 'left'; fg.fillStyle = '#f3f1e6'; fg.font = `500 40px ${DISPLAY}`; ['Kiritimati', 'Auckland', 'Sydney', 'Tokyo', 'Cairo', 'London', 'New York', 'Honolulu'].forEach((c, i) => { const x = i < 4 ? 50 : 350, y = 140 + (i % 4) * 66; fg.fillText(`${i + 1}. ${c}`, x, y); }); fg.strokeStyle = 'rgba(243,241,230,.6)'; fg.lineWidth = 3; fg.setLineDash([10, 9]); fg.beginPath(); fg.moveTo(46, 408); fg.lineTo(594, 408); fg.stroke(); fg.setLineDash([]); fg.textAlign = 'center'; fg.fillStyle = '#ff9d8f'; fg.font = `700 48px ${DISPLAY}`; fg.fillText(s, 320, 472, 590); ft.needsUpdate = true; };
  plan(); const board = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.925), new THREE.MeshStandardMaterial({ map: ft, emissiveMap: ft, emissive: 0xffffff, emissiveIntensity: .25, roughness: .95 })); board.position.set(3.55, 2.46, -D + .32); scene.add(board); wood.add(box(2.42, 2.14, .1, .03), C.oak, [3.55, 2.46, -D + .25]);
  wood.add(box(2.5, .1, .8, .03), C.oak, [3.35, .92, -9.65]); for (const x of [2.2, 4.5]) for (const z of [-9.95, -9.35]) wood.add(box(.1, .9, .1, .02), C.bark, [x, .45, z]);
  shiny.add(cyl(.2, .2, .025, 20), C.cream, [3.95, .985, -9.5]); for (const [a, b, h] of [[0, 0, 0], [.08, .05, .035], [-.08, .04, .03]]) felt.add(cyl(.085, .085, .03, 14), '#b9783a', [3.95 + a, 1.015 + h, -9.5 + b]); shiny.add(cyl(.065, .055, .2, 14), '#fbfaf5', [4.3, 1.07, -9.5]);
  const globe = new THREE.Group(); { const c = canvas(1024, 512, (g) => { g.fillStyle = '#2f6fa8'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#6da05a'; const land = p => { g.beginPath(); p.forEach(([lon, lat], i) => g[i ? 'lineTo' : 'moveTo']((lon + 180) / 360 * 1024, (90 - lat) / 180 * 512)); g.closePath(); g.fill(); };
      land([[-168, 66], [-140, 70], [-95, 72], [-80, 62], [-60, 54], [-66, 45], [-76, 36], [-81, 26], [-90, 30], [-97, 25], [-90, 16], [-80, 8], [-105, 20], [-115, 31], [-124, 42], [-135, 58], [-160, 58]]); land([[-80, 8], [-60, 9], [-35, -6], [-40, -22], [-58, -36], [-68, -54], [-74, -45], [-70, -18], [-81, -5]]); land([[-17, 15], [-10, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -4], [40, -16], [28, -33], [18, -34], [12, -16], [9, 4], [-8, 5]]); land([[-10, 37], [-9, 43], [0, 48], [8, 54], [6, 60], [20, 70], [60, 70], [100, 76], [140, 73], [178, 67], [160, 58], [142, 52], [128, 40], [121, 30], [108, 18], [104, 2], [98, 10], [88, 22], [78, 8], [70, 22], [57, 25], [45, 13], [35, 30], [28, 38], [14, 40], [3, 43]]); land([[114, -22], [130, -12], [142, -11], [153, -28], [146, -39], [130, -32], [116, -34]]); land([[-50, 60], [-22, 70], [-30, 83], [-60, 80]]); g.fillStyle = '#f2f6fb'; g.fillRect(0, 478, 1024, 34); g.fillRect(0, 0, 1024, 18); });
    globe.add(new THREE.Mesh(sph(.27, 32, 22), new THREE.MeshStandardMaterial({ map: tex(c), roughness: .45 }))); globe.position.set(2.28, 1.38, -9.6); globe.rotation.z = -.4; scene.add(globe); shiny.add(cyl(.13, .17, .05, 18), C.gold, [2.28, 1, -9.6]).add(cyl(.02, .02, .12, 8), C.gold, [2.28, 1.07, -9.6]).add(tor(.31, .015, 6, 30, 3.5), C.gold, [2.28, 1.38, -9.6], [0, 0, -2]); }

  // toy shelves on both side walls
  for (const s of [-1, 1]) for (const y of [.95, 1.65, 2.35]) {
    wood.add(box(.42, .06, 2.5, .02), C.oak, [s * 6.05, y, -2.25]); let z = -3.35; while (z < -1.15) { const k = Math.floor(rnd(6)), c = pick([C.red, '#2f5f9e', C.pine, '#e0923a', C.gold, C.cream, '#8d6ab0']), x = s * 6.02, t = y + .03;
      if (k === 0) { gift(felt, shiny, x, t, z, .26, rnd(.18, .34), .26, 0, c, c === C.cream ? C.red : C.cream); } else if (k === 1) shiny.add(sph(.13, 14, 10), c, [x, t + .13, z]);
      else if (k === 2) { felt.add(sph(.11, 10, 8), '#a8713f', [x, t + .11, z]).add(sph(.085, 10, 8), '#a8713f', [x, t + .28, z]); for (const q of [-1, 1]) felt.add(sph(.034, 8, 6), '#8a5a30', [x, t + .35, z + q * .06]).add(sph(.04, 8, 6), '#8a5a30', [x - s * .06, t + .05, z + q * .08]); }
      else if (k === 3) { shiny.add(cyl(.06, .06, .16, 12), c, [x, t + .14, z]).add(cyl(.065, .065, .1, 12), '#1a1a22', [x, t + .4, z]).add(cyl(.05, .05, .1, 10), '#1a2a4a', [x, t + .04, z]); felt.add(sph(.055, 10, 8), C.skin, [x, t + .28, z]); }
      else if (k === 4) { shiny.add(box(.16, .12, .26, .02), c, [x, t + .11, z]).add(cyl(.05, .05, .16, 10), C.gold, [x, t + .2, z + .05], [Math.PI / 2, 0, 0]); for (const q of [-.08, .08]) shiny.add(cyl(.045, .045, .19, 10), '#1a1a22', [x, t + .045, z + q], [0, 0, Math.PI / 2]); }
      else { felt.add(box(.16, .16, .16, .02), c, [x, t + .08, z]).add(box(.14, .14, .14, .02), pick([C.gold, C.cream, C.red]), [x, t + .23, z], [0, .5, 0]); } z += rnd(.32, .46); }
  }

  /* ---------- the two games ---------- */
  const ez = STATIONS.pictionary, jp = STATIONS.jeopardy, sk = sketcher(), wb = winkingBoard(), bs = [felt, wood, shiny, glow], proxies = [];
  const at = (s, x, y, z) => { const v = new THREE.Vector3(x, y, z).applyAxisAngle(up, s.ry); return [s.pos[0] + v.x, v.y, s.pos[2] + v.z]; };
  for (const b of bs) b.push(ez.pos, [0, ez.ry, 0]);
  for (const s of [-1, 1]) wood.add(taper([[s * .85, 0, .1], [s * .3, 2.55, -.12]], [.045, .04], { seg: 2, rad: 8 }), C.oak); wood.add(taper([[0, 0, -.8], [0, 2.5, -.14]], [.045, .04], { seg: 2, rad: 8 }), C.oak).add(box(2.2, .08, .24, .02), C.oak, [0, .84, .08]).add(box(2.12, 1.62, .06, .02), '#d9c7a0', [0, 1.67, -.02]);
  [['#c1202f', -.8], ['#dda02e', -.6], ['#1d6a4b', -.4], ['#2f5f9e', .55]].forEach(([c, x]) => shiny.add(cyl(.065, .06, .11, 12), '#e9e4da', [x, .935, .1]).add(cyl(.056, .056, .01, 12), c, [x, .992, .1])); wood.add(cyl(.012, .012, .42, 6), C.gold, [.75, .9, .14], [0, 0, 1.45]);
  for (const b of bs) b.pop();
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.5), new THREE.MeshStandardMaterial({ map: sk.t, emissiveMap: sk.t, emissive: 0xffffff, emissiveIntensity: .3, roughness: .9 })); paper.position.set(...at(ez, 0, 1.67, .02)); paper.rotation.y = ez.ry; scene.add(paper);
  for (const b of bs) b.push(jp.pos, [0, jp.ry, 0]);
  wood.add(box(2.62, 1.86, .34, .08), '#7d1420', [0, 1.66, -.12]).add(box(2.2, .74, .5, .04), '#6b1019', [0, .38, -.12]); for (const y of [.72, 2.6]) shiny.add(box(2.7, .06, .4, .02), C.gold, [0, y, -.1]);
  [-.62, 0, .62].forEach((x, i) => { shiny.add(cyl(.15, .17, .06, 18), '#e9e4da', [x, .5, .16], [Math.PI / 2, 0, 0]); shiny.add(sph(.11, 16, 10), ['#c1202f', '#1d8a5b', '#2f6fc4'][i], [x, .5, .2], [0, 0, 0], [1, 1, .7]); });
  const N = 34; for (let i = 0; i < N; i++) { const u = i / N * 8.36; let x, y; if (u < 2.46) { x = -1.23 + u; y = 2.5; } else if (u < 4.18) { x = 1.23; y = 2.5 - (u - 2.46); } else if (u < 6.64) { x = 1.23 - (u - 4.18); y = .82; } else { x = -1.23; y = .82 + (u - 6.64); } glow.add(sph(.032, 8, 6), '#ffd98c', [x, y, .08]); halIn.push([...at(jp, x, y, .1), .3, '#c98436']); }
  for (const b of bs) b.pop();
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.55), new THREE.MeshBasicMaterial({ map: wb.t })); scr.position.set(...at(jp, 0, 1.66, .062)); scr.rotation.y = jp.ry; scene.add(scr);
  for (const s of [ez, jp]) {
    const m = sign(s.name, 2.1, .525); m.position.set(...at(s, 0, 2.98, .06)); m.rotation.y = s.ry; scene.add(m); wood.push(s.pos, [0, s.ry, 0]).add(box(2.2, .62, .08, .03), '#6b4128', [0, 2.98, 0]); for (const k of [-1, 1]) wood.add(cyl(.018, .018, 1.6, 5), '#d9c7a0', [k * .9, 4.05, 0]); wood.pop();
    const mt = canvas(256, 256, (g) => { g.translate(128, 128); g.fillStyle = '#e8b04a'; g.beginPath(); g.arc(0, 0, 126, 0, 7); g.fill(); g.fillStyle = s === ez ? '#1d5a43' : '#1d3f80'; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.fill(); g.fillStyle = '#fff1d6'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - Math.PI / 2, r = i % 2 ? 30 : 74; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
    const mm = new THREE.Mesh(new THREE.CircleGeometry(.62, 36), new THREE.MeshStandardMaterial({ map: tex(mt), roughness: 1, emissive: 0xffc060, emissiveIntensity: .08 })); mm.rotation.set(-Math.PI / 2, 0, s.ry); mm.position.set(s.spot[0], .022, s.spot[1]); scene.add(mm); s.mat = mm.material; scene.add(blob(s.pos[0], s.pos[2], 3.2, 2.2));
    s.eye = at(s, 0, 1.67, 1.05); s.look = at(s, 0, 1.67, 0);
    const pr = new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.4, .8)); pr.visible = false; pr.position.set(...at(s, 0, 1.7, 0)); pr.rotation.y = s.ry; pr.updateMatrixWorld(); pr.userData.go = s === ez ? 'pictionary' : 'jeopardy'; scene.add(pr); proxies.push(pr);
  }
  scene.add(blob(tx, tz, 3.4), blob(3.35, -9.6, 3.4, 1.8));

  scene.add(green.mesh(), stone.mesh(mat.stone), felt.mesh(mat.felt), wood.mesh(mat.wood), snow.mesh(mat.snow), shiny.mesh(mat.shiny), glow.mesh(mat.glow, { cast: false, receive: false }));
  const H1 = halos(hal), H2 = halos(halIn); scene.add(H1, H2);

  /* ---------- lights ---------- */
  const lamp = new THREE.PointLight(0xffe0bf, 25, 14, 1.6); lamp.position.set(0, 2.95, -4.3); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.004; lamp.shadow.normalBias = .04; lamp.shadow.radius = 4; scene.add(lamp);
  const fire = new THREE.PointLight(0xff8a42, 13, 7, 1.6); fire.position.set(0, .9, fz + .95); scene.add(fire);
  const porch = new THREE.PointLight(0xffb25a, 14, 9, 1.7); porch.position.set(0, 2.5, 1.9); scene.add(porch);
  const spots = [ez, jp].map(s => { const l = new THREE.PointLight(0xfff0d8, 4, 4.2, 1.5); l.position.set(...at(s, 0, 2.6, 1.5)); scene.add(l); return l; });

  // what you can't walk through, inside
  const solids = [[tx, tz, 1.3], [-3.5, -8.5, .5], [-3.95, -7.75, .45], [3.35, -9.6, 1.0], [2.5, -9.6, .7], [4.3, -9.6, .7], [0, fz, 1.2], [-1.3, fz, .8], [1.3, fz, .8]]; for (const s of [ez, jp]) for (const k of [-.9, 0, .9]) { const p = at(s, k, 0, -.1); solids.push([p[0], p[2], .5]); }

  return { door, solids, proxies, stations: STATIONS, lamp, halosOut: H1, halosIn: H2,
    tick(t, dt, inside) {
      flame.uniforms.t.value = t; fire.intensity = 11 + Math.sin(t * 11) * 1.6 + Math.sin(t * 17.3) * 1.3 + Math.sin(t * 5.1) * 1.2; globe.rotation.y += dt * .35; plan();
      if (inside > .02) { sk.tick(t); wb.tick(t); }
      for (const m of smoke) { const p = (m.userData.p + t * .05) % 1; m.position.set(p * p * 2.6 + Math.sin(p * 9 + m.userData.p * 20) * .22, 9.6 + p * 6, -D + .5); const s = .7 + p * 3; m.scale.set(s, s, 1); m.material.opacity = Math.sin(p * Math.PI) * .32 * (1 - inside); }
    } };
}
