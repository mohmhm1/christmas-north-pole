// Shared building blocks: canvas textures, materials, and a Batch that merges many small shapes into one draw call.
import * as THREE from 'three';
import { mergeGeometries } from '/vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '/vendor/RoundedBoxGeometry.js';
export { THREE };

// repeatable randomness, so the village is the same village every visit
let seed = 20261224;
export const rnd = (a = 1, b) => { seed = (seed * 1664525 + 1013904223) >>> 0; const r = seed / 4294967296; return b === undefined ? r * a : a + r * (b - a); };
export const pick = a => a[Math.floor(rnd() * a.length)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(c, rx = 1, ry = 1, color = true) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const noise = (size, lo, hi, dots) => canvas(size, size, (g, w, h) => {
  g.fillStyle = `rgb(${lo},${lo},${lo})`; g.fillRect(0, 0, w, h);
  for (let i = 0; i < dots; i++) { const v = Math.round(rnd(lo, hi)); g.fillStyle = `rgba(${v},${v},${v},.5)`; const r = rnd(.5, 2.2); g.fillRect(rnd(w), rnd(h), r, r); }
});
const grain = canvas(256, 256, (g, w, h) => {
  g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 190; i++) { const v = Math.round(rnd(120, 255)); g.strokeStyle = `rgba(${v},${v},${v},.35)`; g.lineWidth = rnd(.6, 3); const x = rnd(w), a = rnd(1, 4), p = rnd(6.28); g.beginPath(); for (let y = 0; y <= h; y += 8) g.lineTo(x + Math.sin(y / h * 6.283 + p) * a, y); g.stroke(); }
});

const soft = canvas(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
export const softTex = tex(soft);

const S = o => new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true, ...o });
export const mat = {
  felt: S({ bumpMap: tex(noise(256, 90, 200, 9000), 3, 3, false), bumpScale: 1.6 }),
  wood: S({ map: tex(grain), roughness: .82, bumpMap: tex(grain, 1, 1, false), bumpScale: 1.2 }),
  snow: S({ bumpMap: tex(noise(256, 120, 220, 5000), 2, 2, false), bumpScale: 1.1, roughness: .92 }),
  shiny: S({ roughness: .28, metalness: .15 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};

export const box = (w, h, d, r = .04) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const sph = (r, a = 18, b = 14) => new THREE.SphereGeometry(r, a, b);
export const cyl = (r1, r2, h, n = 14) => new THREE.CylinderGeometry(r1, r2, h, n);
export const cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n);
export const tor = (r, t, a = 8, b = 28, arc = 6.2832) => new THREE.TorusGeometry(r, t, a, b, arc);
export const prism = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };

// a tube along a curve whose thickness changes: antlers, moustaches, hat tips, candy canes
export function taper(points, radii, { seg = 24, rad = 10, color } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), fr = curve.computeFrenetFrames(seg, false);
  const pos = [], nor = [], uv = [], col = [], ix = [], P = new THREE.Vector3(), N = new THREE.Vector3(), C = new THREE.Color();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, f = u * (radii.length - 1), k = Math.min(Math.floor(f), radii.length - 2), r = lerp(radii[k], radii[k + 1], f - k); curve.getPointAt(u, P);
    for (let j = 0; j <= rad; j++) {
      const a = j / rad * Math.PI * 2; N.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
      pos.push(P.x + N.x * r, P.y + N.y * r, P.z + N.z * r); nor.push(N.x, N.y, N.z); uv.push(j / rad, u);
      if (color) { C.set(color(u, j / rad)); col.push(C.r, C.g, C.b); }
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); return g;
}

const Q = new THREE.Quaternion(), EU = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), COL = new THREE.Color();
const compose = (p, r, s) => new THREE.Matrix4().compose(V1.set(...p), Q.setFromEuler(EU.set(...r)), typeof s === 'number' ? V2.set(s, s, s) : V2.set(...s));
export class Batch {
  constructor() { this.parts = []; this.stack = [new THREE.Matrix4()]; }
  push(p = [0, 0, 0], r = [0, 0, 0], s = 1) { this.stack.push(this.stack.at(-1).clone().multiply(compose(p, r, s))); return this; }
  pop() { this.stack.pop(); return this; }
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (color != null || !g.attributes.color) { COL.set(color ?? '#fff'); const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = COL.r; a[i * 3 + 1] = COL.g; a[i * 3 + 2] = COL.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    g.clearGroups(); g.applyMatrix4(compose(p, r, s)).applyMatrix4(this.stack.at(-1)); this.parts.push(g); return this;
  }
  geometry() { return mergeGeometries(this.parts, false); }
  mesh(material, { cast = true, receive = true } = {}) { const m = new THREE.Mesh(this.geometry(), material); m.castShadow = cast; m.receiveShadow = receive; return m; }
}

// soft halos around lamps and bulbs, all in one draw call. items: [x, y, z, size, color]
export function halos(items) {
  const g = new THREE.BufferGeometry(), c = new THREE.Color();
  g.setAttribute('position', new THREE.Float32BufferAttribute(items.flatMap(i => i.slice(0, 3)), 3));
  g.setAttribute('size', new THREE.Float32BufferAttribute(items.map(i => i[3]), 1));
  g.setAttribute('color', new THREE.Float32BufferAttribute(items.flatMap(i => { c.set(i[4]); return [c.r, c.g, c.b]; }), 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { map: { value: softTex }, px: { value: 900 }, t: { value: 0 } },
    vertexShader: `attribute float size; varying vec3 c; varying float f; uniform float px, t; void main(){ c=color; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(size*px/-v.z, 420.); f=(.82+.18*sin(t*2.+position.x*9.+position.y*7.+position.z*5.))*smoothstep(90.,30.,-v.z); }`,
    fragmentShader: `uniform sampler2D map; varying vec3 c; varying float f; void main(){ gl_FragColor=vec4(c, texture2D(map,gl_PointCoord).a*f*.75);
        #include <colorspace_fragment>
 }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}

// a dark soft patch under things, cheaper and steadier than live shadows
const blobMat = new THREE.MeshBasicMaterial({ map: softTex, color: 0x000000, transparent: true, opacity: .55, depthWrite: false });
export function blob(x, z, w, d = w, y = .02) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blobMat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; return m; }

export const C = { red: '#b81f2d', deep: '#7d1420', cream: '#fff1d6', gold: '#e8b04a', pine: '#1d5a43', moss: '#3f7d4e', snow: '#eef4ff', ice: '#bcd6f2', bark: '#6b4128', oak: '#a06a3c', night: '#12264d', skin: '#f1b993' };
export const BULBS = ['#ff4d4d', '#ffcf5a', '#5fd08a', '#6db7ff', '#ff9a4a'];

// a gift box with ribbon and bow, base sitting at y = 0
export function gift(felt, shiny, x, y, z, w, h, d, ry, paper, ribbon) {
  for (const b of [felt, shiny]) b.push([x, y, z], [0, ry, 0]);
  felt.add(box(w, h, d, .02), paper, [0, h / 2, 0]);
  shiny.add(box(w * 1.015, h * 1.012, d * .16, .004), ribbon, [0, h / 2, 0]).add(box(w * .16, h * 1.012, d * 1.015, .004), ribbon, [0, h / 2, 0]);
  const r = Math.min(w, d) * .17; for (const s of [-1, 1]) shiny.add(tor(r, r * .3, 6, 14), ribbon, [s * r * .95, h + r * .55, 0], [0, 0, s * .5], [1, .7, 1]);
  felt.pop(); shiny.pop();
}
