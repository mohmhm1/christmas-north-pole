// Loads the baked landmarks behind Sleigh Run (scripts/bake-city.py). They sit far off, so there are no shadows and no fog:
// `far` mixes in the sky's haze instead, `flood` is floodlighting, `glow` makes the warm window pixels shine,
// `lit` is the share of windows lit up on walls that have none painted on.
import { THREE } from './kit.js';
import { LITE } from './real.js';
const cache = {};
async function fetchOne(n) {
  const r = await fetch(`/models/city/${n}.bin`); if (!r.ok) throw new Error(n + ' ' + r.status);
  const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), k0 = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, k0))), src = new Uint8Array(b, 4 + k0); let o = 0;
  const get = (T, bytes, dim, count = h.nv) => { const a = new T(count * dim); for (let c = 0; c < dim; c++) { let v = 0; for (let i = 0; i < count; i++) { let d = 0; for (let k = 0; k < bytes; k++) d |= src[o + k * count + i] << (8 * k); v = (v + d) | 0; a[i * dim + c] = v; } o += count * bytes; } return a; };
  const q = get(Uint16Array, 2, 3), pos = new Float32Array(q.length); for (let i = 0; i < q.length; i++) pos[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(get(Int8Array, 1, 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(get(Uint16Array, 2, 2), 2, true)); g.setIndex(new THREE.BufferAttribute(get(Uint32Array, 4, 1, h.ni), 1));
  const t = await new THREE.TextureLoader().loadAsync(`/models/city/${n}-${LITE ? 1024 : 2048}.webp`); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { g, t, h };
}
export async function landmark(n, { lit = 0, glow = 0, flood = .3, tint = '#ffffff', haze = '#000000', far = .15 } = {}) {
  cache[n] = cache[n] || fetchOne(n).catch(() => fetchOne(n)); const { g, t, h } = await cache[n];
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .9, fog: false, side: THREE.DoubleSide }), u = { uG: { value: glow }, uF: { value: new THREE.Color(tint).multiplyScalar(flood) }, uH: { value: new THREE.Color(haze) }, uA: { value: 1 }, uL: { value: lit } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN = normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uG, uA, uL; uniform vec3 uF, uH; varying vec3 vP, vN;')
    .replace('#include <emissivemap_fragment>', '{ vec3 c = diffuseColor.rgb; float w = smoothstep(.16, .5, c.r) * smoothstep(1.7, 3.2, c.r / (c.b + .02)); totalEmissiveRadiance += c * uF + c * vec3(1., .82, .55) * w * uG;\n if (uL > 0. && abs(vN.y) < .35) { vec2 g = vec2((abs(vN.x) > abs(vN.z) ? vP.z : vP.x) * 38., vP.y * 30.), id = floor(g), q = abs(fract(g) - .5); float r = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453); totalEmissiveRadiance += mix(vec3(1., .72, .36), vec3(.75, .88, 1.), step(.8, fract(r * 57.))) * step(r, uL) * (.35 + fract(r * 91.) * .75) * step(q.x, .3) * step(q.y, .3); } }')
    .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, uH, uA);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'landmark';
  const o = new THREE.Mesh(g, m); let t0 = 0; o.onBeforeRender = () => { t0 = t0 || performance.now(); u.uA.value = 1 + (far - 1) * Math.min(1, (performance.now() - t0) / 900); }; // drifts out of the haze once it has loaded
  o.userData.size = [0, 1, 2].map(i => h.hi[i] - h.lo[i]); return o;
}
