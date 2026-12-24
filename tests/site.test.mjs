// npm test : starts the local server on a spare port and checks pages, files and sign-in. Needs no account and no internet.
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict'; import { spawn, spawnSync } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs';
const root = path.join(import.meta.dirname, '..'), port = 4900 + process.pid % 90, U = `http://localhost:${port}`; let s;
before(async () => { const env = { ...process.env, PORT: String(port) }; delete env.KV_REST_API_URL; delete env.KV_REST_API_TOKEN; s = spawn(process.execPath, ['server.mjs'], { cwd: root, env }); await new Promise((ok, no) => { s.stdout.once('data', ok); s.once('exit', c => no(new Error('server stopped: ' + c))); }); });
after(() => s.kill());
const pages = ['/', '/games/pictionary', '/games/jeopardy', '/games/snowboard', '/games/sleigh'];
for (const p of pages) test(`${p} and every file it names`, async () => { const r = await fetch(U + p); assert.equal(r.status, 200); const h = await r.text(), files = [...h.matchAll(/(?:src|href)="(\/[^"?#]*\.\w+)"/g)].map(m => m[1]); assert.ok(files.length > 2); for (const f of new Set(files)) assert.equal((await fetch(U + f)).status, 200, f); });
test('every script parses', () => { for (const d of ['.', 'world', 'games', 'api']) for (const f of fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.js'))) { const r = spawnSync(process.execPath, ['--check', path.join(root, d, f)], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); } });
test('imports point at files that exist', () => { for (const d of ['world', 'games']) for (const f of fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.js'))) for (const [, p] of fs.readFileSync(path.join(root, d, f), 'utf8').matchAll(/^(?:import|export)[^'"]*from '([./][^']+)'/gm)) assert.ok(fs.existsSync(p.startsWith('/') ? path.join(root, p) : path.join(root, d, p)), `${d}/${f} → ${p}`); });
const api = (method, body, cookie) => fetch(U + '/api/session', { method, headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body && JSON.stringify(body) });
test('sign in, save a score, get it back on another device, sign out', async () => {
  assert.equal((await api('GET')).status, 401); assert.equal((await api('POST', { email: 'not an email' })).status, 400);
  const a = await api('POST', { email: 'player@example.com' }), c = a.headers.get('set-cookie').split(';')[0]; assert.equal(a.status, 200); assert.equal((await a.json()).name, 'p•••@example.com');
  assert.equal((await api('POST', { key: 'snowboard', value: { best: 42 } }, c)).status, 200); assert.equal((await api('POST', { key: 'nonsense', value: 1 }, c)).status, 400);
  const b = await api('POST', { email: 'player@example.com' }); assert.equal((await b.json()).data.snowboard.best, 42);
  assert.equal((await api('DELETE', null, c)).status, 200); assert.equal((await api('GET', null, c)).status, 401);
});
