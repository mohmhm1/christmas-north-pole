# Shrinks the generated Sleigh Run landmarks in art/city/*.glb into models/city/.   python3 scripts/bake-city.py [name ...]
import json, struct, io, gzip, os, sys, glob, numpy as np
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); os.makedirs('models/city', exist_ok=True)
def load(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = {5125: '<u4', 5126: '<f4', 5123: '<u2'}[a['componentType']]
        r = np.frombuffer(B, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)); return r.reshape(-1, k) if k > 1 else r
    pr = j['meshes'][0]['primitives'][0]; A = pr['attributes']; m = j['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture']['index']; i = j['images'][j['textures'][m]['source']]; v = j['bufferViews'][i['bufferView']]; o = v.get('byteOffset', 0)
    return acc(A['POSITION']).astype('f8'), acc(A['NORMAL']).astype('f8'), acc(A['TEXCOORD_0']).astype('f8'), acc(pr['indices']).reshape(-1, 3).astype('i8'), Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB')
planes = lambda a, t: b''.join(np.diff(a[:, c].astype('i4'), prepend=0).astype(t).T.copy().view('u1').reshape(-1, np.dtype(t).itemsize).T.tobytes() for c in range(a.shape[1]))
for n in sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob('art/city/*.glb')):
    P, N, U, F, im = load(f'art/city/{n}.glb'); F = F[np.argsort(F.min(1), kind='stable')]
    first = np.full(len(P), 1 << 40); np.minimum.at(first, F.reshape(-1), np.arange(F.size)); order = np.argsort(first)[:len(np.unique(F))]; ren = np.empty(len(P), int); ren[order] = np.arange(len(order)); F = ren[F]; P, N, U = P[order], N[order], U[order]
    P -= [(P[:, 0].min() + P[:, 0].max()) / 2, P[:, 1].min(), (P[:, 2].min() + P[:, 2].max()) / 2]; lo, hi = P.min(0), P.max(0)
    body = planes(np.round((P - lo) / (hi - lo) * 65535), '<u2') + planes(np.round(N * 127), 'i1') + planes(np.round(np.clip(U, 0, 1) * 65535), '<u2') + planes(F.reshape(-1, 1), '<i4')
    hd = json.dumps(dict(nv=len(P), ni=int(F.size), lo=lo.tolist(), hi=hi.tolist())).encode(); open(f'models/city/{n}.bin', 'wb').write(gzip.compress(struct.pack('<I', len(hd)) + hd + body, 9))
    for s, q in ((2048, 80), (1024, 78)): im.resize((s, s), Image.LANCZOS).save(f'models/city/{n}-{s}.webp', quality=q, method=6)
    print(n, 'tris', len(F), 'size', np.round(hi - lo, 2), 'KB', [os.path.getsize(f'models/city/{n}{e}') // 1024 for e in ('.bin', '-2048.webp', '-1024.webp')])
