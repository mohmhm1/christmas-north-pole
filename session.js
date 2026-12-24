// Who is playing. Every page loads this: NP.need() resolves once there is a session, asking for an email the first time. NP.name is that email, shortened.
// NP.get / NP.set read and save this person's own things. The server keeps the real copy; the browser keeps a spare in case the connection drops.
// NP.loading(name, where) covers the page with a spinner and says what is loading; NP.loaded() takes it away.
const NEWS_FROM = '';   // your newsletter's name. Left empty, the sign-in card has no news tick box and nobody is added to a list.
window.NP = (() => {
  const LS = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }, del(k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } } };
  const SPARE = 'np-session-spare', timers = {}; let me = null, remote = false, asking = null;
  const call = async (method, body, keepalive) => { const r = await fetch('/api/session', { method, keepalive, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) }); let j = {}; try { j = await r.json(); } catch (e) { /* no body */ } return { status: r.status, ...j }; };
  const spare = () => LS.set(SPARE, me);
  const ready = (async () => {
    try { const r = await call('GET'); if (r.status === 200) { remote = true; me = { name: r.name, data: r.data || {} }; spare(); return; } if (r.status === 401) { remote = true; me = null; LS.del(SPARE); return; } } catch (e) { /* offline */ }
    me = LS.get(SPARE);
  })();
  async function start(email, news) {
    try { const r = await call('POST', { email, news }); if (r.status === 200) { remote = true; me = { name: r.name, data: r.data || {} }; spare(); return ''; } if (r.status === 429) return 'Too many people signed in from here just now. Try again in a while.'; if (r.status === 400) return 'That email doesn’t look right. Check it and try again.'; } catch (e) { /* offline: play on this device only */ }
    remote = false; me = { name: email.trim().replace(/^(.)[^@]*/, '$1•••'), data: {} }; spare(); return '';
  }
  function ask() {
    return asking || (asking = new Promise(done => {
      const d = document.createElement('dialog'); d.className = 'np-card'; d.setAttribute('aria-labelledby', 'np-t');
      d.innerHTML = '<form><h2 id="np-t">Who’s visiting?</h2><label for="np-email">Your email</label><input id="np-email" type="email" maxlength="254" autocomplete="email" inputmode="email" placeholder="you@example.com" aria-describedby="np-use" required><p id="np-use" class="np-use">We only use your email to keep your session and game data saved. ' + (NEWS_FROM ? 'We won’t send you anything unless you tick the box below. ' : 'We won’t send you anything. ') + 'Kids, ask a grown-up to enter theirs.</p>' + (NEWS_FROM ? `<label class="np-news"><input id="np-news" type="checkbox"><span>Yes, email me news from ${NEWS_FROM} too. (Optional)</span></label>` : '') + '<p class="np-err" role="alert"></p><button>Come on in</button></form>';
      document.body.appendChild(d); d.addEventListener('cancel', e => e.preventDefault()); const i = d.querySelector('#np-email'), nw = d.querySelector('#np-news'), b = d.querySelector('button'), er = d.querySelector('.np-err');
      d.querySelector('form').onsubmit = async e => { e.preventDefault(); if (!i.value.trim()) return i.focus(); b.disabled = true; er.textContent = ''; const bad = await start(i.value, !!nw && nw.checked); b.disabled = false; if (bad) { er.textContent = bad; return; } d.close(); d.remove(); asking = null; done(me); };
      d.showModal(); i.focus();
    }));
  }
  let slow = 0; const box = () => { let l = document.getElementById('load'); if (!l) { l = document.createElement('div'); l.id = 'load'; l.setAttribute('role', 'status'); l.innerHTML = '<i class="np-spin"></i><b></b>'; document.body.appendChild(l); } return l; };
  const late = l => { clearTimeout(slow); slow = setTimeout(() => { if (!l.classList.contains('on')) return; const p = document.createElement('p'), home = location.pathname === '/'; p.className = 'slow'; p.innerHTML = `Still loading. Your connection may be slow. <a href="${home ? '/' : location.href.replace(/[&"<>]/g, c => `&#${c.charCodeAt(0)};`)}">Try again</a>`; l.querySelector('.slow')?.remove(); l.appendChild(p); }, 15000); };
  const loading = (what, where = '') => { const l = box(); l.querySelector('.slow')?.remove(); l.dataset.for = where; l.querySelector('b').textContent = what; void l.offsetWidth; l.classList.add('on'); late(l); }, loaded = () => { clearTimeout(slow); document.getElementById('load')?.classList.remove('on'); };
  { const l = document.getElementById('load'); if (l) late(l); } addEventListener('pageshow', e => { if (e.persisted) loaded(); });
  addEventListener('click', e => { const a = e.target.closest?.('a[href^="/"]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return; const g = (a.pathname.match(/^\/games\/(\w+)/) || [])[1]; loading(g ? `Loading ${g[0].toUpperCase()}${g.slice(1)}` : 'Loading the North Pole', g); });
  const push = (k, now) => { clearTimeout(timers[k]); delete timers[k]; if (remote && me) call('POST', { key: k, value: me.data[k] ?? null }, now).then(r => { if (r.status === 401) { remote = false; } }).catch(() => {}); };
  addEventListener('pagehide', () => { for (const k of Object.keys(timers)) push(k, true); });
  return {
    ready, loading, loaded, get name() { return me && me.name; },
    async need() { await ready; return me || ask(); },
    get(k, d) { const v = me && me.data[k]; return v === undefined || v === null ? d : v; },
    set(k, v) { if (!me) return; me.data[k] = v; spare(); clearTimeout(timers[k]); timers[k] = setTimeout(() => push(k), 400); },
    async leave() { for (const k of Object.keys(timers)) { clearTimeout(timers[k]); delete timers[k]; } try { await call('DELETE'); } catch (e) { /* offline */ } me = null; LS.del(SPARE); },
  };
})();
