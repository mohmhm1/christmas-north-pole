# Turns the two generated models in art/ into the one the site loads: head grafted on the body, real eye sockets, a mouth
# that opens, a skeleton with smooth weights, small textures.   python3 scripts/bake-santa.py
import json, struct, io, gzip, os, numpy as np
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); Image.MAX_IMAGE_PIXELS = None
def load(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = {5125: '<u4', 5126: '<f4', 5123: '<u2'}[a['componentType']]
        r = np.frombuffer(B, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)); return r.reshape(-1, k) if k > 1 else r
    pr = j['meshes'][0]['primitives'][0]; A = pr['attributes']; im = []
    for i in j['images']: v = j['bufferViews'][i['bufferView']]; o = v.get('byteOffset', 0); im.append(Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB'))
    return acc(A['POSITION']).astype('f8'), acc(A['NORMAL']).astype('f8'), acc(A['TEXCOORD_0']).astype('f8'), acc(pr['indices']).reshape(-1, 3).astype('i8'), im
def samp(im, uv):
    a = np.asarray(im); h, w = a.shape[:2]; return a[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)].astype('f8') / 255
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def weld(P): _, inv = np.unique(np.round(P * 40000).astype('i8'), axis=0, return_inverse=True); return inv.reshape(-1)
def comps(n, E):
    p = np.arange(n)
    while True:
        q = p.copy(); np.minimum.at(q, E[:, 0], p[E[:, 1]]); np.minimum.at(q, E[:, 1], p[E[:, 0]]); q = q[q]
        if (q == p).all(): return p
        p = q
edges = lambda F: np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
def compact(F, *A): u, inv = np.unique(F, return_inverse=True); return (inv.reshape(-1, 3), *[a[u] for a in A])

# ---- head ----
P, N, U, F, him = load('art/santa-head.glb'); C = samp(him[0], U); FACE = np.zeros((len(P), 4))
eyes = []
for k in (-1, 1):
    ex, ey = k * .0728, .1348
    op = (np.abs(P[:, 0] - ex) < .034) & (P[:, 1] > .1262) & (P[:, 1] < .1445) & (P[:, 2] > .15)
    ir = op & (np.hypot(P[:, 0] - ex, P[:, 1] - ey) < .0125); q = P[ir]; R = .031
    c = np.array([ex, ey, np.percentile(q[:, 2], 60) - R]); r = np.linalg.norm(P - c, axis=1)
    sat = C.max(1) - C.min(1); ball = op & (np.abs(r - R) < .0055) & ((sat < .17) | (C.max(1) < .3)) & (((P[:, 0] - ex) / .034) ** 2 + ((P[:, 1] - ey) / .0095) ** 2 < 1)
    eyes.append(dict(c=c, R=R, kill=ball)); print('eye', k, c, 'verts', ball.sum())
    # the upper lid swings down over the ball; skin above it stretches to follow
    d = P - c; th = np.arctan2(d[:, 1], d[:, 2]); rr = np.hypot(d[:, 1], d[:, 2]); u = np.clip(np.abs(P[:, 0] - ex) / .041, 0, 1); up = .30 * np.sqrt(np.clip(1 - u ** 2, 0, 1)) + .02; lo = -.24 * np.sqrt(np.clip(1 - u ** 2, 0, 1)) - .02; crease = 1.05
    m = (th > lo + .02) & (th < crease) & (P[:, 2] > c[2]) & (np.abs(P[:, 0] - ex) < .043) & ~ball & (rr < .075)
    t = np.where(th < up, lo, lo + (th - up) / (crease - up) * (crease - lo)); fall = 1 - ss(.75, 1, u); sel = m & (th >= up * .55)
    nr = np.maximum(rr, R * 1.045); FACE[sel, 1] = ((np.sin(t) * nr - d[:, 1]) * fall)[sel]; FACE[sel, 2] = ((np.cos(t) * nr - d[:, 2]) * fall)[sel]
ax = np.abs(P[:, 0]); seam = np.interp(ax, [0, .03, .05, .08, .1, .13, .17, .22, .3], [-.0065, -.007, -.0095, -.0155, -.027, -.036, -.036, -.03, 0])
jaw = ss(0, 1, (seam - P[:, 1]) / np.interp(ax, [.036, .075], [.0035, .034])) * (P[:, 2] > .05) * ss(.27, .15, ax) * (1 - .62 * ss(-.06, -.36, P[:, 1])); FACE[:, 0] = jaw
FACE[:, 3] = np.exp(-((P[:, 1] - .19) / .026) ** 2 - ((ax - .08) / .05) ** 2) * (P[:, 2] > .1)
kill = eyes[0]['kill'] | eyes[1]['kill']; w = weld(P); kw = np.zeros(w.max() + 1, bool); np.logical_or.at(kw, w, kill); K = kw[w]
drop = K[F].sum(1) >= 2; j3 = jaw[F]; drop |= (np.ptp(j3, axis=1) > .2) & (ax[F].max(1) < .056) & (P[F][:, :, 2].min(1) > .18)
# keep hat, hair, beard and fur collar; of the red coat only a narrow skirt that tucks under the body's own coat
red = (C[:, 0] > .2) & (C[:, 1] < C[:, 0] * .45); col = np.interp(P[:, 2], [-.4, -.3, 0, .2, .4], [-.03, -.05, -.17, -.29, -.36]); coat = red & (P[:, 1] < col) 
cw = np.zeros(w.max() + 1, bool); np.logical_or.at(cw, w, coat); E = w[edges(F)]; dist = np.where(cw, 99, 0)
for i in range(1, 7): d2 = dist.copy(); np.minimum.at(d2, E[:, 0], dist[E[:, 1]] + 1); np.minimum.at(d2, E[:, 1], dist[E[:, 0]] + 1); dist = d2
dv = dist[w]; drop |= (dv[F].max(1) > 5); F = F[~drop]
tuck = np.clip(dv, 0, 5) / 5 * coat; P = P - N * (tuck * .035)[:, None]
cc = comps(w.max() + 1, w[edges(F)])[w]; big = np.bincount(cc[F[:, 0]], minlength=len(P)); F = F[big[cc[F[:, 0]]] > 260]
S, T = .285, np.array([-.001, .355, -.019])
hcol = P[:, 1] - np.interp(P[:, 2], [-.4, -.3, 0, .2, .4], [-.05, -.06, -.18, -.30, -.40]); headw = ss(-.05, .07, hcol)
F, HP, HN, HU, HF, HW = compact(F, P * S + T, N, U, FACE * [1, S, S, 1], headw); hF = F
eye_out = [dict(c=(e['c'] * S + T).tolist(), R=e['R'] * S) for e in eyes]; print('head', len(HP), len(hF))

# ---- body ----
P, N, U, F, bim = load('art/santa-body.glb'); C = samp(bim[0], U); w = weld(P)
cen = P[F].mean(1); F = F[~((cen[:, 1] > .325) | ((cen[:, 1] > .28) & (cen[:, 2] > .045)) | ((cen[:, 1] > .3) & (np.abs(cen[:, 0]) > .1) & (cen[:, 0] > 0) & (cen[:, 1] > .335)))]
cc = comps(w.max() + 1, w[edges(F)])[w]; big = np.bincount(cc[F[:, 0]], minlength=len(P)); F = F[big[cc[F[:, 0]]] > 400]
B = ['hips', 'spine', 'chest', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR']; ix = {b: i for i, b in enumerate(B)}
J = dict(hips=[0, -.06, -.01], spine=[0, .02, -.01], chest=[0, .13, -.012], head=[0, .325, -.03])
for s, k in (('L', 1), ('R', -1)): J.update({'arm' + s: [k * .112, .243, -.022], 'fore' + s: [k * .188, .118, -.030], 'hand' + s: [k * .262, .012, -.012], 'thigh' + s: [k * .068, -.10, -.015], 'shin' + s: [k * .083, -.295, -.03], 'foot' + s: [k * .098, -.45, -.03]})
J['tipL'], J['tipR'] = [.306, -.07, .012], [-.306, -.07, .012]
nW = w.max() + 1; WP = np.zeros((nW, 3)); WP[w] = P; E = w[edges(F)]
# arms are separate from the coat below the armpit, so find them by what they are joined to
yc = .14; low = (WP[E[:, 0], 1] < yc) & (WP[E[:, 1], 1] < yc); c2 = comps(nW, E[low]); arm = np.zeros(nW, int)
for k in (1, -1): h = np.argmin(np.linalg.norm(WP - np.array([k * .3, -.06, .01]), axis=1)); m = c2 == c2[h]; arm[m] = k; print('arm', k, m.sum(), 'x', np.abs(WP[m, 0]).min())
lab = np.full(nW, ix['chest']); y = WP[:, 1]; lab[y < .075] = ix['spine']; lab[y < -.02] = ix['hips']
for s, k in (('L', 1), ('R', -1)):
    a, e, h, t = (np.array(J[n + s]) for n in ('arm', 'fore', 'hand', 'tip')); d = (e - a) / np.linalg.norm(e - a); m = (arm == k) | ((y >= yc) & (y < .31) & (WP[:, 0] * k > np.interp(y, [.14, .30], [.131, .104])))
    d1 = (h - e) / np.linalg.norm(h - e); b1 = d + d1; d2 = (t - h) / np.linalg.norm(t - h); b2 = d1 + d2; lab[m] = ix['arm' + s]; lab[m & ((WP - e) @ b1 > 0)] = ix['fore' + s]; lab[m & ((WP - h) @ b2 > 0)] = ix['hand' + s]
    g = (arm == 0) & (y < -.095) & (WP[:, 0] * k > 0); legs = g & (((np.hypot(WP[:, 0] - k * .08, WP[:, 2] + .02) < .078) & (y < -.1)) | (y < -.139)); lab[legs] = ix['thigh' + s]; lab[legs & (y < J['shin' + s][1])] = ix['shin' + s]; lab[legs & (y < J['foot' + s][1] + .02)] = ix['foot' + s]
W = np.eye(len(B))[lab]; deg = np.bincount(E.reshape(-1), minlength=nW).astype('f8'); deg[deg == 0] = 1
def blur(W, n):
    for _ in range(n):
        s = np.zeros_like(W); 
        for c in range(W.shape[1]):
            if W[:, c].any(): s[:, c] = np.bincount(E[:, 0], W[E[:, 1], c], nW) + np.bincount(E[:, 1], W[E[:, 0], c], nW)
        W = .4 * W + .6 * s / deg[:, None]
    return W
W = blur(W, 60)
# the coat's skirt rides with the legs
sk = (arm == 0) & ~np.isin(lab, [ix[b + s] for b in ('thigh', 'shin', 'foot') for s in 'LR']); f = ss(-.02, -.12, y) * .86 * sk; side = ss(-.06, .06, WP[:, 0]); W = W * (1 - f)[:, None]; W[:, ix['thighL']] += f * side; W[:, ix['thighR']] += f * (1 - side)
W = W[w]; F, BP, BN, BU, W = compact(F, P, N, U, W); print('body', len(BP), len(F))

# ---- together ----
HWt = np.zeros((len(HP), len(B))); HWt[:, ix['head']] = HW; HWt[:, ix['chest']] = 1 - HW
P = np.concatenate([BP, HP]); N = np.concatenate([BN, HN]); U = np.concatenate([BU, HU]); W = np.concatenate([W, HWt]); FC = np.concatenate([np.zeros((len(BP), 4)), HF]); nb = len(F); F = np.concatenate([F, hF + len(BP)])
o = []; 
for a, b in ((0, nb), (nb, len(F))): o.append(F[a:b][np.argsort(F[a:b].min(1), kind='stable')])
F = np.concatenate(o); first = np.full(len(P), 1 << 40); np.minimum.at(first, F.reshape(-1), np.arange(F.size)); order = np.argsort(first); ren = np.empty(len(P), int); ren[order] = np.arange(len(P)); F = ren[F]; P, N, U, W, FC = (a[order] for a in (P, N, U, W, FC))
top = np.argsort(-W, 1)[:, :4]; tw = np.take_along_axis(W, top, 1); tw /= tw.sum(1, keepdims=True); q = np.round(tw * 255).astype(int); q[:, 0] += 255 - q.sum(1); top[q == 0] = 0
lo, hi = P.min(0), P.max(0); fs = np.abs(FC).max(0) + 1e-9
planes = lambda a, t: b''.join(np.diff(a[:, c].astype('i4'), prepend=0).astype(t).T.copy().view('u1').reshape(-1, np.dtype(t).itemsize).T.tobytes() for c in range(a.shape[1]))
body = planes(np.round((P - lo) / (hi - lo) * 65535), '<u2') + planes(np.round(N * 127), 'i1') + planes(np.round(np.clip(U, 0, 1) * 65535), '<u2') + planes(top, 'u1') + planes(q, 'u1') + planes(np.round(FC / fs * 127), 'i1') + planes(F.reshape(-1, 1), '<i4')
hd = json.dumps(dict(nv=len(P), ni=int(F.size), split=nb * 3, lo=lo.tolist(), hi=hi.tolist(), face=fs.tolist(), bones=B, joints=J, eyes=eye_out, headT=T.tolist(), headS=S)).encode()
os.makedirs('models', exist_ok=True); open('models/santa.bin', 'wb').write(gzip.compress(struct.pack('<I', len(hd)) + hd + body, 9)); print('santa.bin', os.path.getsize('models/santa.bin') // 1024, 'KB', len(P), 'verts', len(F), 'tris')
for n, im in (('body', bim), ('head', him)):
    for big, sz in (('', 2048), ('-hi', 4096)):
        if big and n == 'body': continue
        im[0].resize((sz, sz), Image.LANCZOS).save(f'models/santa-{n}{big}.webp', quality=84, method=6)
    im[1].resize((1024, 1024), Image.LANCZOS).save(f'models/santa-{n}-mr.webp', quality=80, method=6)
for f in sorted(os.listdir('models')): print(f, os.path.getsize('models/' + f) // 1024, 'KB')
