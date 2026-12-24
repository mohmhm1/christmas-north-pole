// One private session per person. The browser holds a random id in a cookie that page scripts can't read; everything else is here.
// Nothing checks that an email belongs to the person typing it, so what follows an email to another device is only scores and
// questions already seen. A Jeopardy game in progress has players' names in it and stays with the session.
// The browser is only ever told a shortened email (s•••@example.com).
//   GET                     → { ok, name, data }        401 when nobody is signed in
//   POST { email, news }    → starts a session           news: true adds them to your news list (see NEWS_FROM in session.js) (429 if one address starts far too many)
//   POST { key, value }     → saves one thing for this person: the games call this
//   DELETE                  → signs out; scores stay with the email
const crypto = require('node:crypto'), { run, ready } = require('./_store.js');
const DAYS = 60, TTL = DAYS * 86400, KEYS = new Set(['pictionary', 'jeopardy', 'jeopardy-played', 'snowboard', 'sleigh']), MAX = 24000, PER_HOUR = 300;
const K = sid => `northpole:session:${sid}`, P = email => `northpole:player:${crypto.createHash('sha256').update(email).digest('hex')}`, NEWS = 'northpole:news', HERE = new Set(['jeopardy']);
const short = email => email.replace(/^(.)[^@]*/, '$1•••');
const load = async key => { const [flat] = await run([['HGETALL', key], ['EXPIRE', key, TTL]]), h = {}; for (let i = 0; i < flat.length; i += 2) h[flat[i]] = flat[i + 1]; return h; };
const saved = (...hs) => { const h = Object.assign({}, ...hs), data = {}; for (const k of KEYS) if (h['d:' + k]) { try { data[k] = JSON.parse(h['d:' + k]); } catch (e) { /* skip what can't be read */ } } return data; };
const cookie = (req, sid, age) => `np_session=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.VERCEL || (req.headers['x-forwarded-proto'] || '').startsWith('https') ? '; Secure' : ''}`;
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!ready()) return res.status(503).json({ ok: false, error: 'no database' });
  try {
    const sid = ((req.headers.cookie || '').match(/(?:^|;\s*)np_session=([\w-]{32})(?:;|$)/) || [])[1];
    if (req.method === 'GET') {
      if (!sid) return res.status(401).json({ ok: false });
      const h = await load(K(sid)); if (!h.email) return res.status(401).json({ ok: false });
      const data = saved(await load(P(h.email)), h);
      res.setHeader('Set-Cookie', cookie(req, sid, TTL)); return res.status(200).json({ ok: true, name: short(h.email), data });
    }
    if (req.method === 'DELETE') { if (sid) await run([['DEL', K(sid)]]); res.setHeader('Set-Cookie', cookie(req, '', 0)); return res.status(200).json({ ok: true }); }
    if (req.method !== 'POST') return res.status(405).json({ ok: false });
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return res.status(415).json({ ok: false });
    let b = req.body || {}; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } } if (!b || typeof b !== 'object') b = {};
    if (b.email !== undefined) {
      const email = String(b.email).trim().toLowerCase(); if (email.length > 254 || !/^[^\s@<>"',;:\\\p{C}]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]+$/u.test(email)) return res.status(400).json({ ok: false, error: 'email' });
      const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'local').split(',')[0].trim(), rk = `northpole:new:${crypto.createHash('sha256').update(ip).digest('hex').slice(0, 20)}`;
      const [n] = await run([['INCR', rk], ['EXPIRE', rk, 3600]]); if (n > PER_HOUR) return res.status(429).json({ ok: false, error: 'busy' });
      const id = crypto.randomBytes(24).toString('base64url'); await run([['HSET', K(id), 'email', email, 'since', String(Date.now())], ['EXPIRE', K(id), TTL], ...(b.news === true ? [['HSET', NEWS, email, new Date().toISOString()]] : [])]);
      res.setHeader('Set-Cookie', cookie(req, id, TTL)); return res.status(200).json({ ok: true, name: short(email), data: saved(await load(P(email))) });
    }
    if (!sid) return res.status(401).json({ ok: false });
    if (!KEYS.has(b.key)) return res.status(400).json({ ok: false, error: 'key' });
    const v = JSON.stringify(b.value ?? null); if (v.length > MAX) return res.status(413).json({ ok: false });
    const h = await load(K(sid)); if (!h.email) return res.status(401).json({ ok: false });
    const to = HERE.has(b.key) ? K(sid) : P(h.email); await run([['HSET', to, 'd:' + b.key, v], ['EXPIRE', to, TTL]]); return res.status(200).json({ ok: true });
  } catch (e) { console.error(e); return res.status(500).json({ ok: false }); }
};
