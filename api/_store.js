// Where sessions live. On Vercel: Upstash Redis over REST (KV_REST_API_URL / KV_REST_API_TOKEN).
// On your own machine without those, a plain in-memory store, so `npm run dev` behaves the same until you restart it.
const URL_ = process.env.KV_REST_API_URL, TOKEN = process.env.KV_REST_API_TOKEN, mem = new Map();
const ready = () => !!(URL_ && TOKEN) || !process.env.VERCEL;
async function run(cmds) {
  if (URL_ && TOKEN) {
    const r = await fetch(`${URL_}/multi-exec`, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmds) }), j = await r.json();
    if (!r.ok || !Array.isArray(j)) throw new Error('store: ' + (j.error || r.status)); return j.map(x => { if (x.error) throw new Error('store: ' + x.error); return x.result; });
  }
  return cmds.map(([c, k, ...a]) => {
    const e = mem.get(k); if (e && e.until && e.until < Date.now()) mem.delete(k); const v = mem.get(k);
    if (c === 'HGETALL') return v ? Object.entries(v.h).flat() : [];
    if (c === 'HSET') { const x = v || { h: {} }; for (let i = 0; i < a.length; i += 2) x.h[a[i]] = String(a[i + 1]); mem.set(k, x); return 1; }
    if (c === 'EXISTS') return v ? 1 : 0;
    if (c === 'DEL') return mem.delete(k) ? 1 : 0;
    if (c === 'EXPIRE') { if (v) v.until = Date.now() + a[0] * 1000; return v ? 1 : 0; }
    if (c === 'INCR') { const x = v || { n: 0 }; x.n++; mem.set(k, x); return x.n; }
    throw new Error('store: unknown ' + c);
  });
}
module.exports = { run, ready };
