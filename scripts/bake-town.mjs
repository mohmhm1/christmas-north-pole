// Turns art/town/*.glb (three houses or trees standing in a row) into models/town/: split apart, fitted to a plot, and
// saved at three levels of detail that share one texture. Then run scripts/bake-town-tex.py for the textures.
//   node scripts/bake-town.mjs [name …]     (no name: all five)
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import { MeshoptSimplifier as MS } from 'meshoptimizer';
process.chdir(path.join(import.meta.dirname, '..')); await MS.ready; fs.mkdirSync('models/town', { recursive: true });
export const BASE = -3.2;
// cuts: where to split along x. w: width, h: height, d: deepest it may be, front: where the front of the house ends up
const JOBS = {
  sydney: { cuts: [-.16, .18], fit: [{ w: 9.6, h: 10.4 }, { w: 9.2, h: 10 }, { w: 9.4, h: 10.3 }], d: 10.6, front: 5.5, tris: [15000, 6000, 1500] },
  cairo: { cuts: [-.195, .165], fit: [{ w: 9.6, h: 9.9 }, { w: 9.6, h: 11.3 }, { w: 9.8, h: 10.3 }], d: 10.6, front: 5.4, tris: [15000, 6000, 1500] },
  newyork: { cuts: [-.195, .175], fit: [{ w: 10.5, h: 9.9 }, { w: 10.5, h: 9.9 }, { w: 10.5, h: 9.9 }], d: 11.4, front: 6.6, tris: [15000, 6000, 1500] },
  // the elves' workshops: generated too shallow, so everything behind the front is drawn out to `deep`, except the chimney
  elves: { cuts: [-.176, .172], fit: [{ w: 4, h: 4.2 }, { w: 4, h: 4.2 }, { w: 4, h: 4.2 }], d: 9, front: 1.88, deep: 3.7, tris: [30000, 9000, 2600] },
  trees: { cuts: [-.18, .085], fit: [{ h: 9.4 }, { h: 8.2 }, { h: 7.2 }], tris: [7000, 2200, 600] },
};
function load(f) {
  const b = fs.readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), B = b.subarray(28 + n), acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], T = { 5125: Uint32Array, 5126: Float32Array, 5123: Uint16Array }[a.componentType], o = (v.byteOffset || 0) + (a.byteOffset || 0), s = Buffer.from(B.subarray(o, o + a.count * k * T.BYTES_PER_ELEMENT)); return new T(s.buffer.slice(s.byteOffset, s.byteOffset + s.length)); };
  const p = j.meshes[0].primitives[0]; return { P: acc(p.attributes.POSITION), N: acc(p.attributes.NORMAL), U: acc(p.attributes.TEXCOORD_0), F: Uint32Array.from(acc(p.indices)) };
}
const planes = (a, bytes, dim) => { const n = a.length / dim, o = Buffer.alloc(a.length * bytes); let at = 0; for (let c = 0; c < dim; c++) { let last = 0; for (let i = 0; i < n; i++) { const v = a[i * dim + c], d = v - last; last = v; for (let k = 0; k < bytes; k++) o[at + k * n + i] = d >> (8 * k); } at += n * bytes; } return o; };
for (const [name, J] of Object.entries(JOBS).filter(([k]) => process.argv.length < 3 || process.argv.includes(k))) {
  const { P, N, U, F } = load(`art/town/${name}.glb`), parts = [[], [], []]; for (let i = 0; i < F.length; i += 3) { const x = P[F[i] * 3]; parts[x < J.cuts[0] ? 0 : x < J.cuts[1] ? 1 : 2].push(F[i], F[i + 1], F[i + 2]); }
  const out = [], bufs = [];
  parts.forEach((ix, q) => {
    const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const v of ix) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], P[v * 3 + c]); hi[c] = Math.max(hi[c], P[v * 3 + c]); }
    const f = J.fit[q], sy = f.h / (hi[1] - lo[1]), sx = f.w ? f.w / (hi[0] - lo[0]) : sy, sz = f.w ? Math.min(sx, J.d / (hi[2] - lo[2])) : sy, mx = (lo[0] + hi[0]) / 2, z0 = J.front === undefined ? -(lo[2] + hi[2]) / 2 * sz : J.front - hi[2] * sz;
    const p = new Float32Array(P.length), m = new Float32Array(N.length); for (let i = 0; i < P.length; i += 3) { p[i] = (P[i] - mx) * sx; p[i + 1] = (P[i + 1] - lo[1]) * sy; p[i + 2] = P[i + 2] * sz + z0; const a = N[i] / sx, b = N[i + 1] / sy, c = N[i + 2] / sz, l = Math.hypot(a, b, c) || 1; m[i] = a / l; m[i + 1] = b / l; m[i + 2] = c / l; }
    if (J.deep) { const keep = 1.88 - .62, back = J.front - (hi[2] - lo[2]) * sz, k = (keep - (J.front - J.deep)) / (keep - back), st = z => z > keep ? z : keep - (keep - z) * k; const box = [9, -9, 9, -9];
      for (const v of ix) { const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2]; if (x > .5 && y > 3.55 && y < 3.8 && y > 4.25 - .82 * x) { box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], z); box[3] = Math.max(box[3], z); } }
      // the chimney moves as one piece; the snow around it takes up the difference
      const cm = (box[2] + box[3]) / 2, gap = (v, a, b) => Math.max(a - v, v - b, 0), ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
      for (const v of new Set(ix)) { const i = v * 3, x = p[i], y = p[i + 1], z = p[i + 2], d = Math.hypot(gap(x, box[0], box[1]), gap(z, box[2], box[3])), w = y > 2.45 ? ease((.42 - d) / .28) * ease((keep + .12 - z) / .15) : 0; if (z >= keep && !w) continue; p[i + 2] = st(z) * (1 - w) + (st(cm) + z - cm) * w; const q = 1 + (k - 1) * (1 - w); m[i + 2] /= z < keep ? q : 1; const l = Math.hypot(m[i], m[i + 1], m[i + 2]) || 1; m[i] /= l; m[i + 1] /= l; m[i + 2] /= l; }
      console.log('  chimney', box.map(q => q.toFixed(2)).join(' '), 'stretch', k.toFixed(2)); }
    const att = new Float32Array(P.length / 3 * 5); for (let i = 0; i < P.length / 3; i++) { att.set(m.subarray(i * 3, i * 3 + 3), i * 5); att.set(U.subarray(i * 2, i * 2 + 2), i * 5 + 3); }
    const lods = J.tris.map(t => { const src = Uint32Array.from(ix); // keep texture seams whole if that gets close enough; only then let it cut across them, with a high price on smearing
      let [r, e] = MS.simplifyWithAttributes(src, p, 3, att, 5, [.3, .3, .3, 4, 4], null, t * 3, 1); if (r.length > t * 3 * 1.5) [r, e] = MS.simplifyWithAttributes(src, p, 3, att, 5, [.3, .3, .3, 12, 12], null, t * 3, 1, ['Permissive']); return { r, e, t }; });
    if (f.w && !J.deep) { const top = []; for (const x of [-3, -2.4, -1.8, -1.2, -.6, 0, .6, 1.2, 1.8, 2.4, 3]) { let h = 0; for (const v of ix) if (Math.abs(p[v * 3] - x) < .8 && Math.abs(p[v * 3 + 2]) < .75) h = Math.max(h, p[v * 3 + 1]); top.push(x + ':' + (h + BASE).toFixed(1)); } console.log('  roof under a chimney at', top.join(' ')); }
    lods.forEach(({ r }, l) => { const map = new Map(), I = new Int32Array(r.length), ord = []; r.forEach((v, i) => { if (!map.has(v)) { map.set(v, ord.length); ord.push(v); } I[i] = map.get(v); }); const n = ord.length, L = [9e9, 9e9, 9e9], H = [-9e9, -9e9, -9e9]; for (const v of ord) for (let c = 0; c < 3; c++) { L[c] = Math.min(L[c], p[v * 3 + c]); H[c] = Math.max(H[c], p[v * 3 + c]); }
      const qp = new Int32Array(n * 3), qn = new Int32Array(n * 3), qu = new Int32Array(n * 2); ord.forEach((v, i) => { for (let c = 0; c < 3; c++) { qp[i * 3 + c] = Math.round((p[v * 3 + c] - L[c]) / (H[c] - L[c]) * 65535); qn[i * 3 + c] = Math.round(m[v * 3 + c] * 127); } for (let c = 0; c < 2; c++) qu[i * 2 + c] = Math.round(Math.min(1, Math.max(0, U[v * 2 + c])) * 65535); });
      out.push({ part: q, lod: l, nv: n, ni: I.length, lo: L, hi: H }); bufs.push(planes(qp, 2, 3), planes(qn, 1, 3), planes(qu, 2, 2), planes(I, 4, 1)); });
    console.log(name, q, 'size', [sx * (hi[0] - lo[0]), f.h, sz * (hi[2] - lo[2])].map(v => v.toFixed(1)).join(' x '), 'tris', lods.map(l => l.r.length / 3).join(' / '));
  });
  const hd = Buffer.from(JSON.stringify(out)), n4 = Buffer.alloc(4); n4.writeUInt32LE(hd.length); const z = zlib.gzipSync(Buffer.concat([n4, hd, ...bufs]), { level: 9 }); fs.writeFileSync(`models/town/${name}.bin`, z); console.log(name, Math.round(z.length / 1024), 'KB');
}
