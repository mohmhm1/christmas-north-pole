# Textures for models/town/ (see bake-town.mjs). The window panes were generated solid pink: here they become dark glass, plus a
# mask the game uses to switch each house's lights on.   python3 scripts/bake-town-tex.py
import json, struct, io, os, sys, numpy as np
from PIL import Image, ImageFilter
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
for n in sys.argv[1:] or ('sydney', 'cairo', 'newyork', 'elves', 'trees'):
    b = open(f'art/town/{n}.glb', 'rb').read(); k = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + k]); B = b[28 + k:]
    m = j['materials'][j['meshes'][0]['primitives'][0]['material']]['pbrMetallicRoughness']['baseColorTexture']['index']; v = j['bufferViews'][j['images'][j['textures'][m]['source']]['bufferView']]; o = v.get('byteOffset', 0)
    im = Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB')
    if n != 'trees':
        a = np.asarray(im).astype('f4') / 255; r, g, bl = a[..., 0], a[..., 1], a[..., 2]; pink = np.minimum(r, bl) - g; w = np.clip((pink - .18) / .3, 0, 1)
        # whatever pink spilled onto frames and walls goes grey, then the panes turn to dark glass
        spill = np.clip(pink, 0, 1)[..., None] * np.array([1, 0, 1]); a = a - spill * .92; a = a * (1 - w[..., None]) + np.array([.10, .13, .20]) * w[..., None]
        if n == 'newyork':  # the snow came out grey
            v = a.max(2); snow = np.clip((v - .5) / .15, 0, 1) * np.clip((.075 - (v - a.min(2))) / .035, 0, 1); a = a + (np.array([.93, .96, 1.0]) * np.clip(v * 1.32, 0, 1)[..., None] - a) * snow[..., None]
        im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')); mask = Image.fromarray((w * 255).astype('u1')); print(n, 'panes %.1f%%' % (w.mean() * 100))
        for s in (4096, 2048) if n == 'elves' else (2048, 1024): mask.resize((s // 2, s // 2), Image.LANCZOS).save(f'models/town/{n}-lit-{s}.webp', quality=80, method=6)
    for s in (4096, 2048) if n == 'elves' else (2048, 1024): im.resize((s, s), Image.LANCZOS).save(f'models/town/{n}-{s}.webp', quality=82, method=6); print(n, s, os.path.getsize(f'models/town/{n}-{s}.webp') // 1024, 'KB')
