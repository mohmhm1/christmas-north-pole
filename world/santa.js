// Santa in his front room: packing his sack, then stopping to greet whoever walks up. The figure itself lives in figure.js.
import { THREE, lerp, damp, smooth, clamp, mat, sph, Batch, blob, gift, C } from './kit.js';
import { skin, sheet, fur } from './real.js';
import { loadSanta } from './figure.js';

// pose: yaw, lean, head pitch, head yaw, then each arm: forward, out, elbow bend, elbow in
const REST = [0, 0, 0, 0, -.42, .3, -1.25, .72, -.42, .3, -1.25, .72];
const KEYS = [
  [0, REST], [1.0, [-1.05, .42, .3, 0, -1.05, .2, -.35, .1, -1.05, .2, -.35, .1]], [1.5, [-1.05, .5, .35, 0, -1.1, .1, -.3, .12, -1.1, .1, -.3, .12]],
  [2.6, [-.15, 0, .3, 0, -.75, .16, -1.15, .22, -.75, .16, -1.15, .22]], [3.5, [.1, 0, .34, .1, -.8, .16, -1.1, .22, -.8, .16, -1.1, .22]], [4.4, [1.0, .08, .2, 0, -1.55, .12, -.45, .12, -1.55, .12, -.45, .12]],
  [4.9, [1.05, .34, .35, 0, -1.25, .12, -.25, .1, -1.25, .12, -.25, .1]], [5.3, [1.05, .25, .3, 0, -1.2, .4, -.2, 0, -1.2, .4, -.2, 0]], [6.3, REST], [7.2, [.35, -.04, -.12, .5, ...REST.slice(4)]], [8.6, [.35, -.04, -.1, .55, -.42, .3, -1.25, .72, -.95, .22, -1.95, .3]], [9.6, REST],
];
const LOOP = 10.4, GRAB = 1.35, DROP = 5.0;
const wob = (x, y, z) => Math.sin(x * 13 + y * 7.3) * .5 + Math.sin(y * 17 + z * 11) * .3 + Math.sin(z * 23 + x * 19 + 1) * .2;

export function buildSanta(scene) {
  const root = new THREE.Group(); root.position.set(0, 0, -6.5); scene.add(root);
  const put = (parent, geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
  /* the present in his hands, the sack it goes into, and the pile it came from */
  const mk = (a, b) => { const g = new THREE.Group(), f = new Batch(), s = new Batch(); gift(f, s, 0, -.12, 0, .27, .24, .25, 0, a, b); g.add(f.mesh(mat.felt), s.mesh(mat.shiny)); g.visible = false; scene.add(g); return g; };
  const held = [mk('#2f5f9e', C.gold), mk(C.cream, C.red), mk(C.pine, C.cream), mk('#c9782c', C.cream)];
  { const f = new Batch(), s = new Batch(), sx = 1.4, sz = -6.85, SK = [[0, .48], [.1, .57], [.3, .6], [.55, .57], [.75, .5], [.9, .41], [.96, .4], [1.05, .47], [1.1, .485]], sp = y => { for (let i = 0; i < SK.length - 1; i++) if (y <= SK[i + 1][0]) return lerp(SK[i][1], SK[i + 1][1], smooth(SK[i][0], SK[i + 1][0], y)); return .485; };
    const bag = sheet(200, 90, (u, v) => { const t = u * 6.28318, y = v * 1.1, r = sp(y) + (.016 * Math.sin(t * 13 + Math.sin(y * 4) * 1.4) + .009 * Math.sin(t * 27 + 1)) * smooth(.35, .95, y) + .012 * wob(Math.sin(t) * .5, y * .7, Math.cos(t) * .5); return [sx + Math.sin(t) * r, y, sz + Math.cos(t) * r]; }, 9, 5), bm = skin.velvet.clone(); bm.color.set('#7a5230'); bm.sheen = .25; bm.sheenColor.set('#d9b98a'); put(scene, bag, bm); const inn = put(scene, new THREE.CircleGeometry(.43, 30).rotateX(-Math.PI / 2).translate(sx, .98, sz), new THREE.MeshStandardMaterial({ color: '#1c100a' }), false);
    put(scene, sheet(120, 10, (u, v) => { const t = u * 6.28318, a = v * 6.28318, r = .418 + Math.cos(a) * .014, y = .935 + Math.sin(a) * .014; return [sx + Math.sin(t) * r, y + .004 * Math.sin(t * 60 + a), sz + Math.cos(t) * r]; }, 30, 1), new THREE.MeshStandardMaterial({ color: '#b48a4a', roughness: .8 }));
    gift(f, s, sx - .15, .92, sz + .06, .28, .3, .28, .5, C.red, C.cream); gift(f, s, sx + .16, .95, sz - .14, .24, .34, .24, -.2, C.pine, C.gold); s.add(sph(.013), '#111', [sx + .1, 1.265, sz + .315]).add(sph(.013), '#111', [sx + .19, 1.265, sz + .3]).add(sph(.016), '#1a0f0a', [sx + .15, 1.225, sz + .36]);
    const t = new Batch(); t.add(sph(.115, 24, 18), '#93602f', [sx + .13, 1.23, sz + .2]).add(sph(.042), '#7d4f26', [sx + .05, 1.33, sz + .2]).add(sph(.042), '#7d4f26', [sx + .21, 1.33, sz + .19]).add(sph(.046), '#c9a26c', [sx + .148, 1.2, sz + .305]); scene.add(fur(t.geometry(), { len: .016, density: 260, layers: 14, vertexColors: true, color: '#ffffff', dark: .55 }));
    for (const [x, y, z, w, h, d, r, a, b] of [[-1.5, 0, -7.1, .75, .5, .65, .2, C.red, C.gold], [-2.1, 0, -6.75, .5, .42, .5, -.3, '#2f5f9e', C.cream], [-1.25, 0, -6.45, .42, .34, .42, .5, C.cream, C.pine], [-1.55, .5, -7.1, .52, .38, .46, -.15, C.pine, C.cream], [-1.5, .88, -7.1, .32, .26, .3, .3, '#c9782c', C.red], [-2.1, .42, -6.75, .3, .3, .3, .1, C.gold, C.red]]) gift(f, s, x, y, z, w, h, d, r, a, b);
    scene.add(f.mesh(mat.felt), s.mesh(mat.shiny), blob(sx, sz, 1.8), blob(-1.65, -6.85, 2.3), blob(0, -6.5, 1.3)); }
  // a soft lamp for his face
  const key = new THREE.PointLight(0xffeedd, 1.25, 4.5, 1.6); key.position.set(-1.25, 2.15, -5.35); scene.add(key);

  const at = t => { let i = 0; while (i < KEYS.length - 1 && KEYS[i + 1][0] <= t) i++; const a = KEYS[i], b = KEYS[i + 1]; if (!b) return a[1]; const u = smooth(a[0], b[0], t); return a[1].map((v, k) => lerp(v, b[1][k], u)); };
  let F = null; const ready = loadSanta({ env: mat.shiny.envMap }).then(f => { F = f; root.add(f.root); return f; });
  let clock = 5.6, g = 0, greetT = 99, look = 0, talking = 0, blink = 2, n = 0, open = 0, dartT = 0, dx0 = 0, dy0 = 0, brow = 0; const A = new THREE.Vector3(), B = new THREE.Vector3(), E = new THREE.Vector3();
  return { root, ready, get figure() { return F; }, get head() { return F ? F.head : root; },
    greet() { greetT = 0; }, set talking(v) { talking = v; }, get talking() { return talking; },
    // loud: how loud his voice is right now, 0 to 1, or -1 when there is only text
    tick(t, dt, eye, near, loud = -1) {
      const busy = clock > GRAB && clock < DROP; g = damp(g, near ? 1 : 0, 4.2, dt); if (g < .4) { clock += dt * (1 - g); if (clock > LOOP) { clock = 0; n = (n + 1) % held.length; } }
      greetT += dt; const face = clamp(Math.atan2(eye.x - root.position.x, eye.z - root.position.z), -1.7, 1.7); look = damp(look, face, 5, dt); if (!F) return;
      const w = smooth(0, .55, greetT) * (1 - smooth(2.9, 3.8, greetT)), breath = Math.sin(t * 1.55), jig = Math.sin(t * 15) * .009 * w, ges = talking * (Math.sin(t * 1.9) * .13 + Math.sin(t * 3.1) * .05), nod = talking * (Math.sin(t * 2.7) * .035 + Math.sin(t * 1.3) * .03);
      const GP = busy ? [look, 0, -.02 + nod, nod, -.75, .16, -1.15, .22, -.75, .16, -1.15, .22] : [look, -.03 * w, -.03 + nod, nod * .8, -.42 + ges, .3 + ges * .4, -1.25 - ges * .5, .72, lerp(-.42 - ges * .7, -.3, w), lerp(.3, 1.35, w), lerp(-1.25, -.3, w), lerp(.72, -1.35 + Math.sin(t * 8.4) * .3, w)];
      const q = at(clock).map((v, i) => lerp(v, GP[i], g)), b = F.bone, sway = Math.sin(t * .6);
      root.rotation.y = q[0] * .72; F.hips(sway * .008, jig - Math.abs(q[1]) * .05, -q[1] * .1, q[1] * .4, 0, sway * .006); b.spine.rotation.set(q[1] * .35, q[0] * .09, 0); b.chest.rotation.set(q[1] * .25, q[0] * .09, 0); b.chest.scale.set(1 + breath * .003, 1, 1 + breath * .008); F.stand();
      F.arm('L', ...q.slice(4, 8)); F.arm('R', ...q.slice(8, 12), lerp(0, -1.4, w * g)); b.head.rotation.set(q[2] - q[1] * .35, q[3] + q[0] * .1, sway * .018 + nod * .3);
      // the face: lids, a gaze with small darts, brows that lift on a word, a jaw that follows the voice
      blink -= dt; if (blink < 0) blink = 1.9 + Math.random() * 3.4; const bl = blink < .17 ? Math.sin(blink / .17 * Math.PI) : 0; dartT -= dt; if (dartT < 0) { dartT = .5 + Math.random() * 1.6; dx0 = (Math.random() - .5) * .08; dy0 = (Math.random() - .5) * .04; }
      root.updateMatrixWorld(true); E.copy(eye); F.head.worldToLocal(E); for (const e of F.eyes) { const x = E.x - e.position.x, y = E.y - e.position.y, z = E.z - e.position.z, gy = near ? clamp(Math.atan2(x, z), -.5, .5) : 0, gx = near ? clamp(-Math.atan2(y, Math.hypot(x, z)), -.3, .3) : .2; e.rotation.y = damp(e.rotation.y, gy + dx0, 22, dt); e.rotation.x = damp(e.rotation.x, gx + dy0, 22, dt); }
      const tgt = talking ? (loud >= 0 ? clamp(loud * 1.5) : .3 + .45 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.7))) : w * .5; open = damp(open, tgt, tgt > open ? 30 : 16, dt); brow = damp(brow, talking * Math.max(0, Math.sin(t * 1.7)) + w, 6, dt); F.face(open, Math.max(bl, near ? 0 : .12), brow);
      held.forEach((m, i) => { m.visible = busy && i === n; });
      if (busy) { A.set(0, -.052, 0); b.handL.localToWorld(A); B.set(0, -.052, 0); b.handR.localToWorld(B); const m = held[n]; m.position.copy(A).add(B).multiplyScalar(.5); m.rotation.y = root.rotation.y + q[0] * .18; if (clock > DROP - .12) m.position.y -= (clock - DROP + .12) * 2; }
    } };
}
