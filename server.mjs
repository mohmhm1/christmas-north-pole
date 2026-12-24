// Local dev server: static files plus /api/*, the way Vercel serves them. `npm run dev`, then http://localhost:4225
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const root = import.meta.dirname, require = createRequire(import.meta.url), port = +process.env.PORT || 4225;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
http.createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (/^\/api\/[a-z]+$/.test(p) && fs.existsSync(path.join(root, p + '.js'))) { let body = ''; for await (const c of req) body += c; req.body = body; res.status = c => { res.statusCode = c; return res; }; res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); }; return require('.' + p + '.js')(req, res); }
  let f = path.join(root, p); if (!f.startsWith(root) || /\/(\.|node_modules)/.test(p)) { res.statusCode = 404; return res.end('Not found'); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream'); res.setHeader('Cache-Control', 'no-store'); fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log(`Santa's house: http://localhost:${port}`));
