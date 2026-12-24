// The houses and trees under Sleigh Run (scripts/bake-town.mjs). Each comes at three levels of detail that share one texture.
// Every house on screen carries its own window colour, so a house that's waiting can light up.
import { THREE, canvas, tex, Batch } from './kit.js';
import { LITE } from './real.js';
export const BASE = -3.2;   // street level: the chimney tops stay at the same height, the houses go down to here
const cache = {}, S = LITE ? 1024 : 2048;
const map = async (f, color) => { const t = await new THREE.TextureLoader().loadAsync('/models/town/' + f); t.flipY = false; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
async function fetchTown(n) {
  const [r, t, lit] = await Promise.all([fetch(`/models/town/${n}.bin`), map(`${n}-${S * (n === 'elves' ? 2 : 1)}.webp`, true), n === 'trees' ? null : map(`${n}-lit-${S * (n === 'elves' ? 2 : 1)}.webp`)]); if (!r.ok) throw new Error(n + ' ' + r.status);
  const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), k0 = new DataView(b).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, k0))), src = new Uint8Array(b, 4 + k0), parts = [[], [], []]; let o = 0;
  const get = (T, bytes, dim, count) => { const a = new T(count * dim); for (let c = 0; c < dim; c++) { let v = 0; for (let i = 0; i < count; i++) { let d = 0; for (let k = 0; k < bytes; k++) d |= src[o + k * count + i] << (8 * k); v = (v + d) | 0; a[i * dim + c] = v; } o += count * bytes; } return a; };
  for (const h of list) {
    const q = get(Uint16Array, 2, 3, h.nv), pos = new Float32Array(q.length); for (let i = 0; i < q.length; i++) pos[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(get(Int8Array, 1, 3, h.nv), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(get(Uint16Array, 2, 2, h.nv), 2, true)); g.setIndex(new THREE.BufferAttribute(get(Uint32Array, 4, 1, h.ni), 1)); parts[h.part][h.lod] = g;
  }
  return { parts, t, lit };
}
const town = n => cache[n] = cache[n] || fetchTown(n).catch(() => fetchTown(n));
// an instanced mesh for each level of detail. sizes: how many of each may be on screen
const instances = (geos, m, sizes, lit) => geos.map((g, l) => { if (lit) g.setAttribute('lit', new THREE.InstancedBufferAttribute(new Float32Array(sizes[l] * 3), 3)); const o = new THREE.InstancedMesh(g, m, sizes[l]); o.frustumCulled = false; o.castShadow = l < 2; o.receiveShadow = true; o.count = 0; o.setColorAt(0, new THREE.Color('#ffffff')); return o; });
export async function loadHouses(n, sizes) {
  const { parts, t, lit } = await town(n), m = new THREE.MeshStandardMaterial({ map: t, roughness: .92, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.uLit = { value: lit }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 lit; varying vec3 vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLit; varying vec3 vLit;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .1 + vLit * smoothstep(.25, .75, texture2D(uLit, vMapUv).r);'); }; m.customProgramCacheKey = () => 'house';
  return parts.map(p => instances(p, m, sizes, true));
}
// kinds: 0 date palm, 1 snowy spruce with lights, 2 fig
export async function loadTrees(kinds, sizes) {
  const { parts, t } = await town('trees'); return kinds.map(k => { const m = new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', k === 1 ? 'totalEmissiveRadiance += diffuseColor.rgb * (.16 + 2.6 * smoothstep(.3, .6, diffuseColor.r) * smoothstep(1.5, 2.6, diffuseColor.r / (diffuseColor.b + .02)));' : 'totalEmissiveRadiance += diffuseColor.rgb * .22;'); }; m.customProgramCacheKey = () => 'tree' + (k === 1); return instances(parts[k].map(g => g.clone()), m, sizes); });
}
const bricks = () => { const t = tex(canvas(256, 256, q => { q.fillStyle = '#d8d2c8'; q.fillRect(0, 0, 256, 256); for (let j = 0; j < 12; j++) for (let i = -1; i < 5; i++) { const v = 118 + Math.random() * 84; q.fillStyle = `rgb(${v},${v * .97},${v * .94})`; q.fillRect(i * 56 + (j % 2) * 28 + 3, j * 21.33 + 3, 50, 16); } for (let i = 0; i < 700; i++) { q.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.12)`; q.fillRect(Math.random() * 256, Math.random() * 256, 3, 2); } })); return t; };
// one chimney for the whole city, open at the top so a present can go in. top: height of the rim
export function chimney(top, wall, cap, snow) {
  const b = new Batch(), plain = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .002, .998); return g; }, B = (w, h, d) => new THREE.BoxGeometry(w, h, d), ring = (w, d, t, h, y, c, f = plain) => { for (const s of [-1, 1]) b.add(f(B(w, h, t)), c, [0, y, s * (d - t) / 2]).add(f(B(t, h, d - t * 2)), c, [s * (w - t) / 2, y, 0]); };
  ring(1.7, 1.5, .3, 3.6, top - 2.0, wall, g => g); ring(1.86, 1.66, .36, .2, top - .62, wall); ring(2.0, 1.8, .42, .2, top - .42, wall); ring(2.16, 1.96, .5, .22, top - .2, cap); b.add(plain(B(1.3, .05, 1.1)), '#0b0807', [0, top - .5, 0]);
  if (snow) { ring(2.2, 2.0, .46, .14, top - .04, '#f4f8ff'); }
  return { geometry: b.geometry(), material: new THREE.MeshStandardMaterial({ map: bricks(), vertexColors: true, roughness: .95 }) };
}

// the elves' workshops. paint recolours only what's painted: 0 shutters and trim, 1 plaster, 2 boards
const PAINTED = ['smoothstep(2.1, 2.9, c.r / (c.g + .008)) * smoothstep(.025, .06, c.r) * (1. - smoothstep(.5, .65, c.r))', 'smoothstep(.28, .42, c.g) * smoothstep(.04, .1, c.r - c.b)', 'smoothstep(1.25, 1.7, c.g / (c.r + .006)) * smoothstep(1.02, 1.2, c.g / (c.b + .006))'], TONE = ['.075', '.62', '.055'];
export async function loadWorkshop(k, paint) {
  const { parts, t, lit } = await town('elves'), m = new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uLit: { value: lit }, uPaint: { value: new THREE.Color(paint || '#ffffff') } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLit; uniform vec3 uPaint; varying vec3 vAt;')
    .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 raw = diffuseColor.rgb; float done = 0.;\n' + (paint ? `{ vec3 c = diffuseColor.rgb; done = clamp(${PAINTED[k]}, 0., 1.) * smoothstep(1.2, 1.32, vAt.z); diffuseColor.rgb = mix(c, uPaint * dot(c, vec3(.3, .6, .1)) / ${TONE[k]}, done); }` : '') + (k ? '' : `{ vec3 c = raw; float a = ${PAINTED[0]} * (1. - smoothstep(1.2, 1.32, vAt.z)); a = clamp(a, 0., 1.); vec3 wood = vec3(.115, .066, .03) * clamp(dot(c, vec3(.3, .6, .1)) / .05, .5, 1.5); raw = mix(c, wood, a); diffuseColor.rgb = mix(diffuseColor.rgb, wood, a); }`))
    .replace('#include <emissivemap_fragment>', '{ vec3 c = raw; float w = smoothstep(.2, .7, texture2D(uLit, vMapUv).r), hi = max(c.r, max(c.g, c.b)), sat = hi - min(c.r, min(c.g, c.b)); totalEmissiveRadiance += diffuseColor.rgb * .1 * (1. - w) + vec3(1.15, .6, .19) * w * (.78 + .34 * sin(vAt.x * 4.3 + 1.) * sin(vAt.y * 5.1)) + c * 2.2 * smoothstep(.42, .6, sat) * (1. - w) * (1. - done); }'); }; m.customProgramCacheKey = () => `workshop${k}${!!paint}`;
  const o = new THREE.LOD(); parts[k].forEach((g, l) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; o.addLevel(x, [0, LITE ? 9 : 16, LITE ? 24 : 42][l]); }); return o;
}

// the snow-laden body inside the needle pines of the village and the snowboard run: three levels of detail and one material.
// Close up, the generated spruce alone looks like paper; needles alone look thin.
export async function loadPineBodies() {
  const { parts, t } = await town('trees'), m = new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nvec3 raw = diffuseColor.rgb; float hi = max(raw.r, max(raw.g, raw.b)), bulb = smoothstep(.3, .5, hi - min(raw.r, min(raw.g, raw.b))) * smoothstep(1.3, 2., raw.r / (raw.b + .02)); diffuseColor.rgb = mix(pow(dot(raw, vec3(.3, .6, .1)), .8) * vec3(1.15, 1.3, 1.6), raw, bulb);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += raw * bulb * 1.8;'); }; m.customProgramCacheKey = () => 'pinebody';
  return { geos: parts[1].map(g => g.clone().scale(.46, .45, .46)), m };
}
