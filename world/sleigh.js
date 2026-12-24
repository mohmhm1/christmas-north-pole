// Santa's sleigh and reindeer, nose towards +x. Parked by the house (outside.js) and flown in Sleigh Run, from the same parts.
import { THREE, box, sph, cyl, cone, tor, taper, gift, C, Batch, mat, softTex } from './kit.js';
import { fur, LITE } from './real.js';

export function sleighInto({ felt, shiny }, loaded = true) {
  const side = new THREE.Shape(); side.moveTo(-1.35, .55); side.bezierCurveTo(-1.6, 1.0, -1.65, 1.5, -1.45, 1.75); side.bezierCurveTo(-1.2, 1.75, -1.0, 1.45, -.75, 1.15); side.bezierCurveTo(-.2, .95, .4, 1.05, .8, 1.15); side.bezierCurveTo(1.15, 1.3, 1.3, 1.6, 1.62, 1.55); side.bezierCurveTo(1.75, 1.2, 1.5, .7, 1.1, .55); side.closePath();
  const sg = new THREE.ExtrudeGeometry(side, { depth: .08, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 14 });
  for (const k of [-.6, .52]) shiny.add(sg, '#a81a28', [0, 0, k]);
  shiny.add(box(2.4, .1, 1.15, .03), '#7d1420', [-.1, .6, 0]).add(box(.1, 1.05, 1.15, .04), '#a81a28', [-1.42, 1.1, 0], [0, 0, .1]).add(box(.1, .75, 1.15, .04), '#a81a28', [1.38, 1, 0], [0, 0, -.35]); felt.add(box(.6, .18, 1, .08), C.pine, [-.55, .95, 0]);
  for (const k of [-.55, .55]) {
    shiny.add(taper([[-1.7, .1, k], [-.6, .06, k], [.8, .06, k], [1.7, .16, k], [2.1, .55, k], [1.95, .85, k], [1.75, .72, k]], [.045, .045], { seg: 40, rad: 8 }), C.gold);
    for (const x of [-1, 0, .9]) shiny.add(cyl(.03, .03, .5, 6), C.gold, [x, .32, k]);
    shiny.add(taper([[-1.45, 1.78, k], [-1.05, 1.5, k], [-.75, 1.18, k], [0, 1.03, k], [.8, 1.18, k], [1.2, 1.45, k], [1.62, 1.58, k]], [.035, .035], { seg: 30, rad: 6 }), C.gold);
  }
  felt.add(sph(.62, 18, 14), '#7a4a2c', [-1, loaded ? 1.3 : 1.08, 0], [0, 0, 0], [.8, loaded ? 1 : .8, .85]); if (loaded) { gift(felt, shiny, .55, .66, .1, .5, .42, .5, .3, C.cream, C.red); gift(felt, shiny, .15, .66, -.25, .4, .7, .4, -.2, C.pine, C.gold); } if (loaded) gift(felt, shiny, -1, 1.85, 0, .34, .26, .34, .6, C.red, C.cream);
}

// one reindeer
export function deerInto({ felt, shiny, glow, hide }, x, z, red, turn, legs = true) {
    for (const b of [felt, shiny, glow, hide]) b.push([x, 0, z], [0, turn, 0]); const coat = '#7a5233', dark = '#5b3a26', pale = '#d9bd98';
    hide.add(sph(.42, 40, 30), coat, [0, 1.05, 0], [0, 0, .05], [1.45, .92, .85]).add(sph(.2, 12, 10), pale, [-.6, 1.15, 0]);
    if (legs) for (const [lx, lz] of [[-.38, -.17], [-.38, .17], [.36, -.17], [.36, .17]]) hide.add(cyl(.075, .05, .8, 14), coat, [lx, .42, lz]), felt.add(cyl(.065, .075, .14, 12), '#2b1c14', [lx, .07, lz]);
    hide.add(taper([[.42, 1.15, 0], [.68, 1.45, 0], [.8, 1.75, 0]], [.25, .19, .16], { seg: 30, rad: 24 }), coat).add(sph(.2, 32, 24), coat, [.86, 1.86, 0], [0, 0, -.3], [1.2, .95, .9]).add(sph(.13, 12, 10), pale, [1.07, 1.77, 0], [0, 0, 0], [1.1, .85, .95]);
    (red ? glow : shiny).add(sph(red ? .075 : .055, 12, 10), red ? '#ff3b30' : '#2b1c14', [1.21, 1.81, 0]);
    for (const k of [-1, 1]) {
      shiny.add(sph(.028, 8, 8), '#120b08', [.98, 1.94, k * .13]); hide.add(cone(.07, .22, 12), coat, [.74, 2.0, k * .2], [k * 1.2, 0, 0]);
      felt.add(taper([[.78, 2.02, k * .08], [.7, 2.25, k * .22], [.62, 2.5, k * .3], [.74, 2.75, k * .34]], [.04, .032, .02], { seg: 14, rad: 6 }), dark).add(taper([[.68, 2.28, k * .23], [.86, 2.4, k * .28], [.95, 2.56, k * .3]], [.028, .012], { seg: 8, rad: 6 }), dark).add(taper([[.62, 2.48, k * .3], [.46, 2.6, k * .33], [.42, 2.74, k * .34]], [.025, .012], { seg: 8, rad: 6 }), dark);
    }
    shiny.add(tor(.3, .045, 6, 20), C.red, [.5, 1.24, 0], [0, 1.2, 0], [1, 1.15, 1]).add(sph(.06, 8, 8), C.gold, [.76, 1.0, 0]);
    for (const b of [felt, shiny, glow, hide]) b.pop();
  }

// the flying version: two pairs that gallop, reins, and a nose that lights the way
export function buildTeam() {
  const root = new THREE.Group(), felt = new Batch(), shiny = new Batch(); sleighInto({ felt, shiny }, false); for (const k of [-.55, .55]) for (const x of [2.7, 5.0]) shiny.add(taper([[1.6, .95, k * .6], [(x + 1.6) / 2, 1.0, k * .9], [x + .8, 1.25, k]], [.016, .016], { seg: 14, rad: 5 }), '#6b3a20'); root.add(felt.mesh(mat.felt), shiny.mesh(mat.shiny));
  const kit = red => { const b = { felt: new Batch(), shiny: new Batch(), glow: new Batch(), hide: new Batch() }; deerInto(b, 0, 0, red, 0, false); const hg = b.hide.geometry(), ms = [b.felt.mesh(mat.felt), b.shiny.mesh(mat.shiny), new THREE.Mesh(hg, mat.felt)]; ms[2].castShadow = true; if (red) ms.push(b.glow.mesh(mat.glow, { cast: false })); return { ms, hg }; }, plain = kit(false), lead = kit(true);
  const lg = new Batch(); lg.add(cyl(.075, .05, .8, 12), '#7a5233', [0, -.4, 0]).add(cyl(.065, .075, .14, 10), '#2b1c14', [0, -.75, 0]); const legG = lg.geometry(), deer = [];
  [[5.0, -.55], [5.0, .55], [2.7, -.55], [2.7, .55]].forEach(([x, z], i) => { const K = i === 0 ? lead : plain, g = new THREE.Group(), body = new THREE.Group(); g.position.set(x, 0, z); g.add(body); for (const m of K.ms) { const c = m.clone(); body.add(c); } body.add(fur(K.hg, { len: .032, density: 210, layers: LITE ? 8 : 9, vertexColors: true, color: '#ffffff', dark: .5, droop: .8 }));
    const legs = [[-.38, -.17], [-.38, .17], [.36, -.17], [.36, .17]].map(([lx, lz], k) => { const l = new THREE.Mesh(legG, mat.felt); l.castShadow = true; l.position.set(lx, .84, lz); body.add(l); return { l, ph: (lx > 0 ? 0 : 2.6) + (lz > 0 ? .5 : 0) }; });
    if (i === 0) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: '#ff4a38', transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(1.1); s.position.set(1.23, 1.81, 0); body.add(s); } root.add(g); deer.push({ body, legs, ph: i * .9 }); });
  return { root, tick(t, pace = 1) { for (const d of deer) { const a = t * 9 * pace + d.ph; d.body.position.y = Math.sin(a) * .09; d.body.rotation.z = Math.sin(a + .9) * .07; for (const { l, ph } of d.legs) l.rotation.z = Math.sin(a + ph) * .62 + .1; } } };
}
