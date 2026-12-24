// Surface realism, all generated: normal-mapped materials, shell fur, strand hair, needle boughs.
import { THREE, rnd, lerp, clamp, smooth, canvas, tex, mat } from './kit.js';

/* ---------- height fields → colour + normal maps ---------- */
import { RECIPES, fbm } from './surface.js';
export { fbm };
const picture = async (n, k) => { const i = new Image(); i.src = `/models/surface/${n}-${k}.webp`; await i.decode(); return i; };
const paint = (size, d) => canvas(size, size, g => g.putImageData(new ImageData(d, size, size), 0, 0));
const surface = async n => { let c, m; try { [c, m] = await Promise.all([picture(n, 'color'), picture(n, 'normal')]); } catch (e) { const r = RECIPES[n](); c = paint(r.size, r.color); m = paint(r.size, r.normal); } return { map: tex(c), normalMap: tex(m, 1, 1, false) }; };
const again = (m, rx, ry = rx) => { const o = {}; for (const k in m) { o[k] = m[k].clone(); o[k].repeat.set(rx, ry); o[k].needsUpdate = true; } return o; };


const [woodM, stoneM, snowM, clothM, leatherM, skinM] = await Promise.all(['wood', 'stone', 'snow', 'cloth', 'leather', 'skin'].map(surface));
Object.assign(mat.wood, again(woodM, 1), { bumpMap: null, roughness: .74 }); mat.wood.normalScale.set(1.1, 1.1);
Object.assign(mat.felt, again(clothM, 2), { bumpMap: null }); Object.assign(mat.snow, again(snowM, 1), { bumpMap: null, roughness: .8 }); mat.snow.normalScale.set(.8, .8);
mat.stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, ...again(stoneM, 1) }); mat.stone.normalScale.set(1.3, 1.3);
export const groundMaps = r => again(snowM, r);
const phys = o => new THREE.MeshPhysicalMaterial({ vertexColors: false, ...o });
export const skin = {
  velvet: phys({ color: '#8a0813', roughness: .88, sheen: 1, sheenRoughness: .42, sheenColor: new THREE.Color('#e0202a').multiplyScalar(.42), ...again(clothM, 7), side: THREE.DoubleSide }),
  leather: phys({ color: '#120d0b', roughness: .42, clearcoat: .35, clearcoatRoughness: .32, ...again(leatherM, 2) }), glove: phys({ color: '#cfc4ae', roughness: .72, sheen: .5, sheenColor: new THREE.Color('#fff'), ...again(leatherM, 2) }),
  brass: phys({ color: '#c8963a', metalness: 1, roughness: .27, ...{ normalMap: again(leatherM, 1).normalMap }, normalScale: new THREE.Vector2(.12, .12) }),
  flesh: phys({ color: '#ffffff', vertexColors: true, roughness: .52, sheen: .35, sheenRoughness: .5, sheenColor: new THREE.Color('#ff9a7a'), emissive: new THREE.Color('#5a1208'), emissiveIntensity: .16, ...again(skinM, 3) }),
};
export const uvs = (g, su, sv, ou = rnd(), ov = rnd()) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * su + ou, a.getY(i) * sv + ov); return g; };
export const LITE = matchMedia('(pointer: coarse)').matches;   // phones: fewer hairs, same Santa
export function sheet(nu, nv, fn, su = 1, sv = 1, auto = true) { const p = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...fn(i / nu, j / nv)); uv.push(i / nu * su, j / nv * sv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } if (auto) { const n = p.length / 3, m = [0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) m[k] += p[i * 3 + k] / n; let vol = 0; const q = (i, k) => p[i * 3 + k] - m[k]; for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]]; vol += q(a, 0) * (q(b, 1) * q(c, 2) - q(b, 2) * q(c, 1)) - q(a, 1) * (q(b, 0) * q(c, 2) - q(b, 2) * q(c, 0)) + q(a, 2) * (q(b, 0) * q(c, 1) - q(b, 1) * q(c, 0)); } if (vol < 0) for (let t = 0; t < ix.length; t += 3) [ix[t + 1], ix[t + 2]] = [ix[t + 2], ix[t + 1]]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  // sew the seam when the sheet closes on itself
  const P = g.attributes.position, N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; if (Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)) < 1e-5) { const v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } } return g; }

/* ---------- fur: the same surface drawn in shells, each keeping only the hairs that reach it ---------- */
export function fur(geo, { len = .03, layers = 20, density = 300, thick = .62, color = '#fff', dark = .5, droop = .35, curl = .3, vertexColors = false } = {}) {
  if (LITE) layers = Math.ceil(layers * .55);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, vertexColors });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { fL: { value: len }, fD: { value: density }, fT: { value: thick }, fN: { value: layers }, fK: { value: dark }, fG: { value: droop }, fC: { value: curl } });
    s.vertexShader = 'varying vec3 vB; varying float vH; uniform float fL,fN,fG,fC;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vB=position; vH=float(gl_InstanceID)/fN; vec3 cw=vec3(sin(position.y*61.+position.z*47.),-.4+sin(position.x*53.+position.z*31.)*.5,cos(position.x*57.+position.y*43.));
      transformed+=normal*vH*fL+cw*fC*fL*vH*vH; transformed.y-=fG*fL*vH*vH;`);
    s.fragmentShader = `varying vec3 vB; varying float vH; uniform float fD,fT,fK; float fh(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q=vB*fD, id=floor(q); float l=.35+.65*fh(id); vec3 c=vec3(fh(id+1.7),fh(id+5.1),fh(id+9.3))*.4+.3; float d=length(fract(q)-c); if(vH>.001&&(vH>l||d>fT*(1.-.8*vH/l))) discard; diffuseColor.rgb*=mix(fK,1.08,pow(vH,.7))*(.88+.2*fh(id+2.2)); }`);
  }; m.customProgramCacheKey = () => 'fur';
  const o = new THREE.InstancedMesh(geo, m, layers), I = new THREE.Matrix4(); for (let i = 0; i < layers; i++) o.setMatrixAt(i, I); o.frustumCulled = false; o.receiveShadow = true; return o;
}

const noFlip = x => { x.fragmentShader = x.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
/* ---------- hair: every strand is its own tapered ribbon. strand(i) → { pts, w, c, out } ---------- */
export function hair(count, strand, segs = 7) {
  const thin = LITE ? .5 : 1; count = Math.round(count * thin);
  const V = count * (segs + 1) * 2, p = new Float32Array(V * 3), n = new Float32Array(V * 3), c = new Float32Array(V * 3), ix = new Uint32Array(count * segs * 6); let v = 0, k = 0; const a = new THREE.Vector3(), t = new THREE.Vector3(), s = new THREE.Vector3(), o = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < count; i++) { const S = strand(i), tilt = rnd(-1.1, 1.1);
    for (let j = 0; j <= segs; j++) { const u = j / segs, P = S.pts[j], Q = S.pts[Math.min(j + 1, segs)], R = S.pts[Math.max(j - 1, 0)]; t.set(Q[0] - R[0], Q[1] - R[1], Q[2] - R[2]).normalize(); o.set(...S.out(P)).normalize(); s.crossVectors(t, o).normalize(); const w = S.w * (LITE ? 1.6 : 1) * (u < .75 ? 1 : lerp(1, .12, (u - .75) / .25)); a.copy(o).addScaledVector(s, tilt * .75).normalize(); s.multiplyScalar(Math.cos(tilt * .6)).addScaledVector(o, Math.sin(tilt * .6)); col.set(S.c).multiplyScalar(lerp(.62, 1.04, smooth(0, .35, u)));
      for (const q of [-1, 1]) { p.set([P[0] + s.x * w * q, P[1] + s.y * w * q, P[2] + s.z * w * q], v * 3); n.set([a.x, a.y, a.z], v * 3); c.set([col.r, col.g, col.b], v * 3); v++; }
      if (j < segs) { const b = v - 2; ix.set([b, b + 1, b + 2, b + 2, b + 1, b + 3], k); k += 6; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide }); m.onBeforeCompile = noFlip; m.customProgramCacheKey = () => 'hair';
  const o2 = new THREE.Mesh(g, m); o2.frustumCulled = false; o2.receiveShadow = true; return o2;
}

/* ---------- boughs: needle branches on cut-out cards ---------- */
const bough = snowy => tex(canvas(256, 512, (g) => { g.lineCap = 'round'; const twig = (x, y, a, L, w) => { const n = Math.floor(L / 2.1); for (let i = 0; i < n; i++) { const t = i / n, px = x + Math.sin(a) * L * t, py = y - Math.cos(a) * L * t; for (const k of [-1, 1]) { const na = a + k * rnd(.55, 1.05), l = rnd(13, 24) * (1 - t * .45), v = rnd(); g.strokeStyle = `hsl(${138 + v * 22},${30 + v * 16}%,${17 + v * 20}%)`; g.lineWidth = rnd(1.4, 2.5); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(na) * l, py - Math.cos(na) * l); g.stroke(); } } g.strokeStyle = '#4b3322'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * L, y - Math.cos(a) * L); g.stroke();
    if (snowy) for (let i = 0; i < n * 1.1; i++) { const t = rnd(.12, 1), px = x + Math.sin(a) * L * t, py = y - Math.cos(a) * L * t; g.fillStyle = `rgba(${rnd(222, 248)},${rnd(232, 250)},255,.94)`; g.beginPath(); g.ellipse(px + rnd(-7, 7), py + rnd(-6, 6), rnd(3, 8.5), rnd(2.5, 6), a, 0, 7); g.fill(); } };
  twig(128, 508, 0, 470, 6); for (let i = 0; i < 9; i++) { const y = 460 - i * 46, L = 128 * (1 - i / 11); for (const k of [-1, 1]) twig(128, y + rnd(-8, 8), k * rnd(.72, .95), L, 3); } }));
const leaf = t => { const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .3, side: THREE.DoubleSide, roughness: .85, vertexColors: true }); m.alphaToCoverage = true; m.onBeforeCompile = noFlip; m.customProgramCacheKey = () => 'leaf'; return m; };
export const needles = leaf(bough(false)), snowNeedles = leaf(bough(true));
export class Boughs {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(p, dir, len, w = len * .55, sag = .25, tone = 1) {
    const d = new THREE.Vector3(...dir).normalize(), up = Math.abs(d.y) > .95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), s = new THREE.Vector3().crossVectors(d, up).normalize(), f = new THREE.Vector3().crossVectors(s, d), N = 3, b = this.p.length / 3; const roll = rnd(-.5, .5); s.multiplyScalar(Math.cos(roll)).addScaledVector(f, Math.sin(roll)); const nn = d.clone().multiplyScalar(.55).addScaledVector(up, .75).normalize(), v = tone * rnd(.72, 1.2);
    for (let j = 0; j <= N; j++) { const t = j / N, y = -sag * len * t * t; for (const q of [-1, 1]) { this.p.push(p[0] + d.x * len * t + s.x * w / 2 * q, p[1] + d.y * len * t + s.y * w / 2 * q + y, p[2] + d.z * len * t + s.z * w / 2 * q); this.n.push(nn.x + s.x * q * .35, nn.y, nn.z + s.z * q * .35); this.u.push(q > 0 ? 1 : 0, t); const e = v * lerp(.42, 1.1, t); this.c.push(e, e, e); } if (j < N) { const o = b + j * 2; this.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } } return this;
  }
  tree(x, y, z, h, r, rows, per) { for (let i = 0; i < rows; i++) { const t = i / (rows - 1), R = r * Math.pow(1 - t, .85) + .05 * r, n = Math.max(4, Math.round(per * (1 - t * .7))); for (let k = 0; k < n; k++) { const a = k / n * 6.283 + i * 1.9 + rnd(.35), yy = y + h * (.08 + t * .86), L = R * rnd(.9, 1.18) + .06 * r; this.add([x + Math.sin(a) * R * .06, yy, z + Math.cos(a) * R * .06], [Math.sin(a), lerp(-.12, .75, t * t), Math.cos(a)], L, L * .62 + .12 * r, .24); } } for (let k = 0; k < 4; k++) this.add([x, y + h * .84, z], [Math.sin(k * 1.6) * .25, 1, Math.cos(k * 1.6) * .25], h * .17, h * .07, 0); return this; }
  garland(pts, len, per = 5) { for (let i = 0; i < pts.length; i++) for (let k = 0; k < per; k++) { const a = k / per * 6.283 + rnd(.9), q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], tx = q[0] - o[0], ty = q[1] - o[1], tz = q[2] - o[2], l = Math.hypot(tx, ty, tz) || 1; const sx = -tz / l, sz = tx / l; this.add(pts[i], [tx / l * .55 + sx * Math.cos(a) * .8, ty / l * .55 + Math.sin(a) * .8, tz / l * .55 + sz * Math.cos(a) * .8], len * rnd(.8, 1.25), len * .6, .12); } return this; }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
  mesh(m = needles, cast = true) { const o = new THREE.Mesh(this.geometry(), m); o.castShadow = cast; o.receiveShadow = true; return o; }
}
