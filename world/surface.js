// The recipes behind the surface textures: wood, stone, snow, cloth, leather, skin. scripts/bake-maps.mjs turns them into models/surface/*.webp,
// because working them out on a phone took longer than downloading them. real.js only falls back to this file if a picture is missing.
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const H = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const vn = (u, v, pu, pv, s) => { const x = u * pu, y = v * pv, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), m = (p, q) => H(((p % pu) + pu) % pu, ((q % pv) + pv) % pv, s); return lerp(lerp(m(i, j), m(i + 1, j), a), lerp(m(i, j + 1), m(i + 1, j + 1), a), b); };
export const fbm = (u, v, pu, pv, oct = 4, s = 1) => { let a = .5, t = 0, w = 0; for (let k = 0; k < oct; k++) { t += a * vn(u, v, pu << k, pv << k, s + k); w += a; a *= .5; } return t / w; };
const cell = (u, v, p, s) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let d1 = 9, d2 = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const ci = ((i + a) % p + p) % p, cj = ((j + b) % p + p) % p, dx = i + a + H(ci, cj, s) - x, dy = j + b + H(ci, cj, s + 9) - y, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return d2 - d1; };
function maps(size, fn, strength) {
  const h = new Float32Array(size * size), color = new Uint8ClampedArray(size * size * 4), normal = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const o = y * size + x, [hh, r, g, b] = fn(x / size, y / size); h[o] = hh; color.set([r * 255, (g ?? r) * 255, (b ?? r) * 255, 255], o * 4); }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const L = h[y * size + (x + size - 1) % size], R = h[y * size + (x + 1) % size], U = h[(y + size - 1) % size * size + x], D = h[(y + 1) % size * size + x], nx = (L - R) * strength, ny = (D - U) * strength, l = 1 / Math.hypot(nx, ny, 1); normal.set([(nx * l * .5 + .5) * 255, (ny * l * .5 + .5) * 255, (l * .5 + .5) * 255, 255], (y * size + x) * 4); }
  return { size, color, normal };
}
export const RECIPES = {
  wood: () => maps(512, (u, v) => { const warp = fbm(u, v, 4, 3, 3, 3) * .12; let k = 0; for (const [ku, kv, r] of [[.27, .22, .05], [.71, .66, .065]]) { const d = Math.hypot((u - ku) * 1, (v - kv) * .55) / r; k = Math.max(k, Math.exp(-d * d * 1.2)); } const g = fbm(u + warp, v, 40, 2, 4, 7), ring = .5 + .5 * Math.sin((u + warp + k * .12) * 120), crack = smooth(.70, .82, fbm(u + warp * .5, v, 24, 2, 3, 21)); const h = g * .55 + ring * .16 - crack * .55 - k * .25, c = clamp(.62 + g * .42 + ring * .07 - crack * .5 - k * .42); return [h, c, c * .97, c * .92]; }, 5),
  stone: () => maps(512, (u, v) => { const a = fbm(u, v, 5, 5, 6, 4), p = smooth(.62, .75, fbm(u, v, 28, 28, 3, 9)); const c = clamp(.55 + a * .6 - p * .22); return [a * 1.1 - p * .35, c, c * .985, c * .96]; }, 7),
  snow: () => maps(512, (u, v) => { const a = fbm(u, v, 5, 5, 5, 2), g = H(Math.floor(u * 512), Math.floor(v * 512), 5); const c = .93 + a * .07; return [a * .8 + g * .07, c]; }, 6),
  cloth: () => maps(256, (u, v) => { const a = Math.sin(u * 6.2832 * 48) * Math.sin(v * 6.2832 * 48) * .5 + .5, f = fbm(u, v, 16, 16, 3, 6); const c = .82 + a * .08 + f * .1; return [a * .35 + f * .5, c]; }, 2.4),
  leather: () => maps(512, (u, v) => { const c1 = Math.min(1, cell(u, v, 42, 3) * 3.2), f = fbm(u, v, 6, 6, 4, 8), c = .68 + c1 * .16 + f * .18; return [c1 * .3 + f * .5, c]; }, 3.2),
  skin: () => maps(512, (u, v) => { const c1 = Math.min(1, cell(u, v, 90, 5) * 2.4), f = fbm(u, v, 12, 12, 4, 3), bl = fbm(u, v, 7, 7, 3, 14); return [c1 * .22 + f * .3, .93 + f * .07, .86 + bl * .14, .85 + bl * .15]; }, 1.8),
};
