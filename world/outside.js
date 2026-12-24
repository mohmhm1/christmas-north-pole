// The North Pole: sky, snow, the village lane, the pole, and the sleigh waiting by the door.
import { THREE, rnd, pick, clamp, lerp, smooth, canvas, tex, mat, box, sph, cyl, cone, tor, prism, taper, Batch, halos, blob, gift, C, BULBS, softTex } from './kit.js';
import { SHOPS } from './shops.js';
import { sleighInto, deerInto } from './sleigh.js';
import { Boughs, snowNeedles, groundMaps, fur, sheet, fbm, LITE } from './real.js';
import { loadWorkshop, loadPineBodies } from './town.js';

// where the snowboard run starts
export const SLOPE = { out: true, pos: [-5.7, 0, 10.6], ry: 1.35, name: 'Snowboard run', href: '/games/snowboard' };
// the sleigh itself: walk up beside it and climb in
export const SLEIGH = { out: true, pos: [6.2, 0, 6.55], ry: -.62, name: 'Sleigh Run', href: '/games/sleigh' };
for (const s of [SLOPE, SLEIGH]) { const n = [Math.sin(s.ry), Math.cos(s.ry)]; s.n = n; s.spot = [s.pos[0] + n[0] * 1.7, s.pos[2] + n[1] * 1.7]; s.back = [s.pos[0] + n[0] * 3.4, s.pos[2] + n[1] * 3.4]; s.yaw = s.ry; s.eye = [s.pos[0] + n[0] * 1.15, 1.35, s.pos[2] + n[1] * 1.15]; s.look = [s.pos[0], 1.3, s.pos[2]]; }

const n2 = (x, z) => Math.sin(x * .21 + 1.3) * Math.cos(z * .17) * .6 + Math.sin(x * .47 + z * .31) * .25 + Math.sin(z * .63 - x * .2) * .15;
export function ground(x, z) {
  const lane = smooth(2.4, 7, Math.abs(x)), yard = Math.max(smooth(8, 14, Math.abs(x)), smooth(9, 14, z) * lane, smooth(-13, -19, z));
  const r = Math.hypot(x, z - 18), hill = smooth(34, 85, r) * 9;
  let h = (n2(x, z) * .55 + .45) * yard * lane + hill * (.7 + .3 * n2(x * .4, z * .4)) * lerp(.15, 1, lane);
  if (Math.abs(x) < 6.6 && z < .1 && z > -10.7) h = -.35; return h;
}

export function buildSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 d; uniform float t;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      vec3 curtain(float a,float e,float o,float base,vec3 lo,vec3 hi){
        float w=base+.10*sin(a*2.1+o+t*.05)+.13*(n(vec2(a*2.6+o,t*.07))-.5);
        float y=e-w; float body=smoothstep(-.012,.03,y)*exp(-max(y,0.)*5.2);
        float rays=.45+.55*n(vec2(a*34.+o*7.+sin(a*5.+t*.12)*1.5,t*.22)); rays*=.55+.65*n(vec2(a*7.-t*.06,o));
        return mix(lo,hi,smoothstep(0.,.3,y))*body*rays; }
      void main(){ vec3 v=normalize(d); float e=v.y, a=atan(v.x,-v.z);
        vec3 c=mix(vec3(.052,.105,.235),vec3(.006,.014,.055),smoothstep(-.02,.62,e));
        c+=vec3(.16,.10,.09)*exp(-max(e,0.)*13.)*.5;
        vec2 g=vec2(a*70.,e*90.); vec2 id=floor(g); float s=h(id); vec2 q=fract(g)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.6;
        c+=step(.93,s)*smoothstep(.13,.0,length(q))*(.65+.35*sin(t*(1.+s*2.)+s*80.))*vec3(.75,.85,1.)*smoothstep(.04,.3,e);
        float fade=smoothstep(2.5,.9,abs(a));
        c+=curtain(a,e,0.,.30,vec3(.05,.62,.36),vec3(.06,.18,.42))*.75*fade;
        c+=curtain(a,e,2.4,.45,vec3(.03,.42,.40),vec3(.30,.07,.32))*.6*fade;
        float mo=distance(v,normalize(vec3(-.62,.55,-.62))); c+=vec3(.95,.93,.82)*smoothstep(.052,.048,mo)+vec3(.20,.25,.36)*exp(-mo*9.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}

export function buildSnowfall(count) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(count * 3), r = new Float32Array(count); for (let i = 0; i < count; i++) { p.set([rnd(40), rnd(24), rnd(40)], i * 3); r[i] = rnd(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, eye: { value: new THREE.Vector3() }, px: { value: 900 }, map: { value: softTex } },
    vertexShader: `attribute float r; uniform float t,px; uniform vec3 eye; varying float a; void main(){ vec3 b=vec3(40.,24.,40.);
      vec3 p=position; p.y-=t*(.7+r*.7); p.x+=sin(t*.5+r*40.)*.7+t*.25; p.z+=cos(t*.4+r*20.)*.6; p=mod(p-eye,b)-b*.5+eye;
      a=.8; if(abs(p.x)<7.2&&p.z<.6&&p.z>-11.&&p.y<7.6-abs(p.x)*.6) a=0.;
      vec4 v=modelViewMatrix*vec4(p,1.); a*=smoothstep(.4,1.6,-v.z)*smoothstep(20.,12.,-v.z); gl_Position=projectionMatrix*v; gl_PointSize=(.045+.05*r)*px/-v.z; }`,
    fragmentShader: `uniform sampler2D map; varying float a; void main(){ if(a<.01) discard; gl_FragColor=vec4(.88,.93,1.,smoothstep(.1,.7,texture2D(map,gl_PointCoord).a)*a); }` });
  const s = new THREE.Points(g, m); s.frustumCulled = false; return s;
}

const cane = taper([[0, 0, 0], [0, .5, 0], [0, .95, 0], [.05, 1.17, 0], [.2, 1.27, 0], [.35, 1.17, 0], [.38, 1.02, 0]], [.055, .055, .055, .055], { seg: 60, rad: 10, color: (u, v) => ((u * 9 + v) % 1) < .5 ? '#c8202f' : '#fff6ea' });

export function buildOutside(scene) {
  const felt = new Batch(), wood = new Batch(), snow = new Batch(), shiny = new Batch(), glow = new Batch(), hal = [], solids = [], shops = [], wait = [];

  // the ground
  const G = new THREE.PlaneGeometry(230, 230, 190, 190); G.rotateX(-Math.PI / 2); G.translate(0, 0, 18);
  const P = G.attributes.position, col = new Float32Array(P.count * 3), c1 = new THREE.Color('#e4edfb'), c2 = new THREE.Color('#93a5c0'), cc = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, ground(x, z)); const lane = (1 - smooth(1.2, 2.3, Math.abs(x + Math.sin(z * .4) * .2))) * smooth(-1, 1, z) * smooth(75, 55, z); cc.copy(c1).lerp(c2, lane * .75); col.set([cc.r, cc.g, cc.b], i * 3); }
  G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.computeVertexNormals();
  const gm = mat.snow.clone(); Object.assign(gm, groundMaps(46)); gm.normalScale.set(1.1, 1.1); const gmesh = new THREE.Mesh(G, gm); gmesh.receiveShadow = true; scene.add(gmesh);

  // pines: needle boughs over a dark core, three different trees
  const kinds = [0, 1, 2].map(i => { const b = new Boughs(); b.tree(0, .3, 0, 4 + i * .35, 1.4 + (i % 2) * .22, 15 + i, 15); return b.geometry(); }), core = new Batch(); core.add(cyl(.09, .15, 1.2, 8), '#3d291c', [0, .5, 0]).add(cone(.5, 3.1, 9), '#1b2f2b', [0, 2.0, 0]);
  const spots = []; let guard = 0;
  while (spots.length < 210 && guard++ < 6000) {
    const x = rnd(-62, 62), z = rnd(-44, 78); if (Math.abs(x) < 9.5 + (z > 12 ? 1 : 0) && z > -13) continue; if (Math.abs(x) < 20 && z > 14 && z < 60) continue; if (x > 0 && x < 13 && z > 1 && z < 14) continue;
    if (spots.some(s => (s[0] - x) ** 2 + (s[1] - z) ** 2 < 6)) continue; spots.push([x, z]);
  }
  for (const [x, z] of [[-8.8, 2.4], [-10.6, 5.6], [-9.4, 9.6], [9.4, -1], [-12.5, 1], [14, 2], [14.5, 9]]) spots.push([x, z]);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), place3 = spots.map(([x, z]) => { const s = rnd(.8, 1.75); return M.compose(new THREE.Vector3(x, ground(x, z) - .1, z), q.setFromAxisAngle(up, rnd(6.28)), new THREE.Vector3(s, s * rnd(.95, 1.25), s)).clone(); });
  const forest = (g, m, list) => { const o = new THREE.InstancedMesh(g, m, list.length); list.forEach((x, i) => o.setMatrixAt(i, x)); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; }; kinds.forEach((g, i) => forest(g, snowNeedles, place3.filter((_, k) => k % 3 === i))); const plain = forest(core.geometry(), mat.felt, place3), late = new THREE.Group(); scene.add(late);
  // more detail in the bodies of the trees you can walk up to
  wait.push(loadPineBodies().then(({ geos, m }) => { const add = (g, l) => late.add(forest(g, m, l)), near = i => Math.abs(spots[i][0]) < 16 && spots[i][1] > -14; add(geos[LITE ? 1 : 0], place3.filter((_, i) => near(i))); add(geos[2], place3.filter((_, i) => !near(i))); scene.remove(plain); }).catch(e => console.error('pines', e)));
  // tracks in the snow, someone has been in and out all day
  const tr = new THREE.InstancedMesh(new THREE.PlaneGeometry(.2, .42).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex, color: 0x1c2b4a, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30 }), 190); for (let i = 0; i < 190; i++) { const w = i % 2 ? 1 : -1, lane = Math.floor(i / 95), z = 1.9 + (i % 95) * .52, x = (lane ? .55 : -.4) + Math.sin(z * .35 + lane * 2) * .35 + w * .12; tr.setMatrixAt(i, M.compose(new THREE.Vector3(x, ground(x, z) + .025, z), q.setFromAxisAngle(up, w * -.16 + Math.cos(z * .35) * .12), new THREE.Vector3(1, 1, 1))); } tr.frustumCulled = false; scene.add(tr);

  // far ridges
  for (const [R, top, hex, seedN] of [[122, 46, '#8fa3c6', 3], [100, 24, '#7f95bd', 8]]) { const G = sheet(300, 34, (u, v) => { const a = u * 6.28318, ridge = 1 - Math.abs(fbm(u, .3, 13, 3, 5, seedN) * 2 - 1), peak = ridge ** 2.2 * top * (.55 + .7 * fbm(u, .7, 5, 3, 2, seedN + 5)), cut = Math.abs(fbm(u, v * .5, 44, 6, 4, seedN + 9) * 2 - 1); const r = R - (1 - v) * 34 + cut * 11 * (1 - v * .7); return [Math.sin(a) * r, -6 + peak * v ** 1.15 + cut * 3.2 * v * (1 - v) * 4 * .8, 18 + Math.cos(a) * r]; }, 1, 1, false);
    const P2 = G.attributes.position, N2 = G.attributes.normal, cl = new Float32Array(P2.count * 3), snowC = new THREE.Color(hex), rock = new THREE.Color('#3b4760'), q2 = new THREE.Color(); for (let i = 0; i < P2.count; i++) { q2.copy(rock).lerp(snowC, smooth(.32, .62, Math.abs(N2.getY(i)))); cl.set([q2.r, q2.g, q2.b], i * 3); } G.setAttribute('color', new THREE.BufferAttribute(cl, 3)); const mm = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); mm.frustumCulled = false; scene.add(mm); }

  // the elves' cottages along the lane
  const board = (text, w, h, bg = '#5b3a22') => { const c = canvas(768, Math.round(768 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = '#e8b04a'; g.lineWidth = 9; g.strokeRect(14, 14, W - 28, H - 28); g.fillStyle = '#fff1d6'; g.font = `800 ${H * .56}px "Sansita Swashed"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H * .53, W - 60); }), t = tex(c); return new THREE.Mesh(box(w, h, .07, .015), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .42, roughness: .8 })); };
  const cottage = (x, z, ry, s, kind, paint) => {
    { const S = SHOPS[shops.length], n = [Math.sin(ry), Math.cos(ry)], m = board(S.sign, 1.5, .31); const o = new THREE.Group(); o.position.set(x, ground(x, z) - .1, z); o.rotation.y = ry; o.scale.setScalar(s); m.position.set(0, 1.9, 1.66); o.add(m); scene.add(o); wait.push(loadWorkshop(kind, paint).then(h => { h.traverse(k => { if (k.isMesh) k.frustumCulled = true; }); o.add(h); }).catch(e => console.error('workshop', e))); shops.push({ i: shops.length, x, z, ry, s, spot: [x + n[0] * 2.75 * s, z + n[1] * 2.75 * s], sign: S.sign }); solids.push([x, z, 1.9 * s]); }
    const y = ground(x, z) - .1;
    const f = new THREE.Vector3(0, 1.4 * s, 2 * s).applyAxisAngle(up, ry); hal.push([x + f.x, y + f.y, z + f.z, 5 * s, '#a8662a']);
  };
  // three kinds of cottage, each painted three ways, and never the same one next door
  cottage(-9.5, 17, 1.15, 1.05, 0, null); cottage(10.5, 21, -1.2, 1.15, 2, null); cottage(-11, 28, 1.3, 1.2, 1, null); cottage(10, 33, -1.35, 1, 0, '#1f4f8a');
  cottage(-9.5, 39, 1.4, 1.05, 2, '#7d1626'); cottage(12, 45, -1.3, 1.25, 1, '#d79a6a'); cottage(-13.5, 50, 1.2, 1.1, 0, '#1d6a4a'); cottage(-17, 21, 1, 1, 1, '#8fb2cf'); cottage(18, 27, -1.1, 1.05, 2, '#1f4a7d');

  // the snowboard run: a board planted in a drift, a sign, a mat to step on
  { const [x, , z] = SLOPE.pos, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = SLOPE.ry; scene.add(g); const c = canvas(256, 1024, (q) => { const r = q.createLinearGradient(0, 0, 0, 1024); r.addColorStop(0, '#b81f2d'); r.addColorStop(.5, '#7d1420'); r.addColorStop(1, '#b81f2d'); q.fillStyle = r; q.fillRect(0, 0, 256, 1024); q.strokeStyle = '#fff1d6'; q.lineWidth = 16; for (const y of [250, 330, 700, 780]) { q.beginPath(); for (let i = 0; i <= 8; i++) q.lineTo(i * 32, y + (i % 2 ? -26 : 26)); q.stroke(); } q.fillStyle = '#ffcf5a'; q.translate(128, 515); q.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .6283, R = i % 2 ? 30 : 74; q.lineTo(Math.sin(a) * R, -Math.cos(a) * R); } q.fill(); });
    const sh = new THREE.Shape(); sh.moveTo(-.14, .16); sh.lineTo(-.125, .85); sh.lineTo(-.14, 1.5); sh.absarc(0, 1.5, .14, Math.PI, 0, true); sh.lineTo(.125, .85); sh.lineTo(.14, .16); sh.absarc(0, .16, .14, 0, Math.PI, true); const bg = new THREE.ExtrudeGeometry(sh, { depth: .018, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, curveSegments: 20 }), U = bg.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) / .28 + .5, U.getY(i) / 1.64); const bm = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ map: tex(c), roughness: .35 })); bm.position.set(-.62, .12, .12); bm.rotation.set(-.1, .1, .12); bm.castShadow = true; g.add(bm);
    const sg = board('Snowboard run', 1.75, .36, '#1f3f78'); sg.position.set(.32, 1.62, .1); sg.rotation.z = -.03; sg.castShadow = true; g.add(sg); const w = new Batch(), sn = new Batch(); w.add(box(.1, 1.75, .1, .02), '#6b4429', [.32, .85, 0]); sn.add(sph(.75, 24, 14), C.snow, [-.3, -.02, 0], [0, 0, 0], [1.35, .36, .8]).add(box(1.7, .08, .13, .04), C.snow, [.32, 1.83, .1], [0, 0, -.03]); g.add(w.mesh(mat.wood), sn.mesh(mat.snow));
    const mt = tex(canvas(256, 256, q => { q.fillStyle = '#e8b04a'; q.beginPath(); q.arc(128, 128, 126, 0, 7); q.fill(); q.fillStyle = '#1f3f78'; q.beginPath(); q.arc(128, 128, 112, 0, 7); q.fill(); q.strokeStyle = '#fff1d6'; q.lineWidth = 11; q.lineCap = 'round'; for (let i = 0; i < 6; i++) { q.save(); q.translate(128, 128); q.rotate(i * Math.PI / 3); q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -82); q.moveTo(-20, -68); q.lineTo(0, -48); q.lineTo(20, -68); q.stroke(); q.restore(); } })); SLOPE.mat = new THREE.MeshStandardMaterial({ map: mt, emissiveMap: mt, emissive: 0xffffff, emissiveIntensity: .1, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }); const mm = new THREE.Mesh(new THREE.CircleGeometry(.62, 48), SLOPE.mat); mm.rotation.x = -Math.PI / 2; mm.position.set(SLOPE.spot[0], ground(...SLOPE.spot) + .05, SLOPE.spot[1]); scene.add(mm); hal.push([x + SLOPE.n[0] * .3, 1.7, z + SLOPE.n[1] * .3, 2.2, '#3a5aa0']); solids.push([x, z, .85]); }

  // lamps down the lane, candy canes for the last stretch
  for (let i = 0; i < 9; i++) {
    const s = i % 2 ? 1 : -1, x = s * 2.75, z = 11.5 + i * 5; const y = ground(x, z);
    shiny.add(cyl(.05, .08, 2.5, 8), '#20352f', [x, y + 1.25, z]).add(cyl(.17, .2, .16, 8), '#20352f', [x, y + .08, z]).add(cone(.24, .2, 6), '#20352f', [x, y + 2.98, z]);
    glow.add(cyl(.14, .1, .34, 6), '#ffd27a', [x, y + 2.7, z]); snow.add(sph(.2, 10, 6), C.snow, [x, y + 3.05, z], [0, 0, 0], [1, .5, 1]); shiny.add(tor(.17, .05, 6, 16), C.pine, [x, y + 2.15, z + .08]);
    hal.push([x, y + 2.7, z, 3.4, '#c98436']); solids.push([x, z, .3]);
  }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const z = 2.6 + i * 1.55; felt.add(cane, null, [s * 1.75, 0, z], [0, s > 0 ? Math.PI : 0, 0]); solids.push([s * 1.75, z, .16]); }

  // the pole itself
  const px = -4.3, pz = 7.2, stripes = tex(canvas(128, 128, (g) => { g.fillStyle = '#fff6ea'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#c1202f'; for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(0, k * 128 + 128); g.lineTo(128, k * 128); g.lineTo(128, k * 128 + 62); g.lineTo(0, k * 128 + 190); g.fill(); } }), 1, 5);
  const pole = new THREE.Mesh(cyl(.19, .19, 4.2, 24), new THREE.MeshStandardMaterial({ map: stripes, roughness: .5 })); pole.position.set(px, 2.1, pz); pole.castShadow = true; scene.add(pole);
  shiny.add(sph(.36, 24, 18), C.gold, [px, 4.5, pz]); snow.add(sph(.9, 16, 10), C.snow, [px, 0, pz], [0, 0, 0], [1, .35, 1]); hal.push([px, 4.5, pz, 2.6, '#7a5a24']); solids.push([px, pz, .8]);
  const plank = (text, y, rz, w) => { const c = canvas(512, 128, (g) => { g.fillStyle = '#8a5730'; g.fillRect(0, 0, 512, 128); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(40,18,6,${rnd(.05, .22)})`; g.lineWidth = rnd(1, 3); const yy = rnd(128); g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(170, yy + rnd(-8, 8), 340, yy + rnd(-8, 8), 512, yy); g.stroke(); } g.fillStyle = '#fff1d6'; g.font = '700 74px "Sansita Swashed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68, 470); }); const m = new THREE.Mesh(box(w, w / 4, .1, .03), new THREE.MeshStandardMaterial({ map: tex(c), roughness: .85 })); m.position.set(px + .1, y, pz + .22); m.rotation.set(0, .28, rz); m.castShadow = true; scene.add(m); snow.add(box(w * .94, .09, .16, .045), C.snow, [px + .1, y + w / 8 + .02, pz + .22], [0, .28, rz]); };
  plank('North Pole', 3.1, .05, 2.1); plank('Santa’s house', 2.4, -.06, 1.8);

  // the sleigh, loaded and waiting
  const sx = 6.3, sz = 6.6, sr = -.62; for (const b of [felt, wood, snow, shiny, glow]) b.push([sx, .02, sz], [0, sr, 0]);
  sleighInto({ felt, shiny });
  // two reindeer in harness
  const hide = new Batch(), deer = (...a) => deerInto({ felt, shiny, glow, hide }, ...a);
  hide.push([sx, .02, sz], [0, sr, 0]); deer(3.35, -.5, true, .08); deer(3.35, .62, false, -.1); hide.pop(); scene.add(fur(hide.geometry(), { len: .032, density: 210, layers: 16, vertexColors: true, color: '#ffffff', dark: .5, droop: .8 })); { const hs = hide.mesh(mat.felt); scene.add(hs); }
  for (const k of [-.5, .62]) shiny.add(taper([[1.6, .85, k * .8], [2.4, .8, k], [3.8, 1.2, k + .1]], [.018, .018], { seg: 12, rad: 5 }), '#6b3a20');
  for (const b of [felt, wood, snow, shiny, glow]) b.pop();
  const nose = new THREE.Vector3(4.56, 1.82, -.58).applyAxisAngle(up, sr); hal.push([sx + nose.x, nose.y, sz + nose.z, 1.1, '#b3261c']);
  const place = (lx, lz, r) => { const v = new THREE.Vector3(lx, 0, lz).applyAxisAngle(up, sr); solids.push([sx + v.x, sz + v.z, r]); }; place(-.8, 0, 1.2); place(.8, 0, 1.2); place(3.4, 0, 1.2);
  scene.add(blob(sx, sz, 5, 3, .04));
  { const s = SLEIGH, mt = tex(canvas(256, 256, q => { q.fillStyle = '#e8b04a'; q.beginPath(); q.arc(128, 128, 126, 0, 7); q.fill(); q.fillStyle = '#1d5a43'; q.beginPath(); q.arc(128, 128, 112, 0, 7); q.fill(); q.fillStyle = '#fff1d6'; q.fillRect(72, 108, 112, 82); q.fillStyle = '#b81f2d'; q.fillRect(118, 108, 20, 82); q.fillRect(72, 138, 112, 18); q.strokeStyle = '#b81f2d'; q.lineWidth = 12; for (const k of [-1, 1]) { q.beginPath(); q.ellipse(128 + k * 24, 88, 24, 15, k * .5, 0, 7); q.stroke(); } })); s.mat = new THREE.MeshStandardMaterial({ map: mt, emissiveMap: mt, emissive: 0xffffff, emissiveIntensity: .1, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }); const mm = new THREE.Mesh(new THREE.CircleGeometry(.62, 48), s.mat); mm.rotation.x = -Math.PI / 2; mm.position.set(s.spot[0], ground(...s.spot) + .05, s.spot[1]); scene.add(mm); }

  // a snowman who has seen many Decembers
  snow.add(sph(.55), C.snow, [-3.6, .45, 3.6]).add(sph(.4), C.snow, [-3.6, 1.15, 3.6]).add(sph(.28), C.snow, [-3.6, 1.68, 3.6]); felt.add(cone(.05, .3, 8), '#e8782a', [-3.5, 1.68, 3.95], [1.5, 0, -.3]).add(tor(.29, .07, 8, 20), C.red, [-3.6, 1.46, 3.6], [1.5, 0, 0]).add(cyl(.2, .22, .32, 16), '#26201f', [-3.6, 2.04, 3.6]).add(cyl(.34, .34, .04, 18), '#26201f', [-3.6, 1.9, 3.6]);
  for (const k of [-1, 1]) shiny.add(sph(.03, 8, 8), '#111', [-3.52 + k * .09, 1.76, 3.86]); for (const y of [1.0, 1.2]) shiny.add(sph(.035, 8, 8), '#111', [-3.48, y, 3.99]); solids.push([-3.6, 3.6, .6]);
  wood.add(taper([[-3.3, 1.2, 3.7], [-2.95, 1.45, 3.8], [-2.75, 1.75, 3.85]], [.025, .012], { seg: 8, rad: 5 }), '#4a2f20').add(taper([[-3.95, 1.2, 3.6], [-4.3, 1.35, 3.7], [-4.45, 1.2, 3.8]], [.025, .012], { seg: 8, rad: 5 }), '#4a2f20');

  scene.add(felt.mesh(mat.felt), wood.mesh(mat.wood), snow.mesh(mat.snow), shiny.mesh(mat.shiny), glow.mesh(mat.glow, { cast: false, receive: false }));
  // warm pools the lamps and windows throw on the snow
  const pools = hal.filter(h => h[4] === '#c98436' || h[4] === '#a8662a').map(h => [h[0], h[2], h[4] === '#c98436' ? 5.5 : 6]); pools.push([0, 3.2, 8], [-3.9, 2, 6], [3.9, 2, 6]);
  const pm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1, 6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex, color: 0xb5651f, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }), pools.length);
  pools.forEach(([x, z, s], i) => pm.setMatrixAt(i, M.compose(new THREE.Vector3(x, ground(x, z) + .07, z), q.identity(), new THREE.Vector3(s, 1, s)))); pm.frustumCulled = false; scene.add(pm);
  const H = halos(hal); scene.add(H); return { solids, halos: H, shops, ready: Promise.all(wait) };
}
