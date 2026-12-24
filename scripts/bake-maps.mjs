// Surface textures (recipes in world/surface.js) → models/surface/*.webp.   node scripts/bake-maps.mjs   (needs python3 with Pillow)
import { RECIPES } from '../world/surface.js'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const out = path.join(import.meta.dirname, '..', 'models', 'surface'); fs.mkdirSync(out, { recursive: true });
for (const [n, make] of Object.entries(RECIPES)) { const r = make(); for (const k of ['color', 'normal']) { const f = path.join(out, `${n}-${k}.webp`);
  execFileSync('python3', ['-c', 'import sys; from PIL import Image; s = int(sys.argv[2]); Image.frombytes("RGBA", (s, s), sys.stdin.buffer.read()).convert("RGB").save(sys.argv[1], quality=int(sys.argv[3]), method=6)', f, String(r.size), k === 'color' ? '86' : '88'], { input: Buffer.from(r[k].buffer) }); console.log(path.basename(f), fs.statSync(f).size >> 10, 'KB'); } }
