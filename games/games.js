// Shared by both games: a toast, beeps, JSON calls, and leaving through the front door.
window.G = (() => {
  const $ = s => document.querySelector(s); let tt;
  const toast = text => { let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = text; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 3500); };
  async function fetchJSON(url, opts = {}) { const r = await fetch(url, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) }, body: opts.body == null ? undefined : JSON.stringify(opts.body) }); let j = {}; try { j = await r.json(); } catch (e) { /* no body */ } return { ...j, ok: r.ok, status: r.status }; }
  const beep = (freq = 660, dur = .15, vol = .18) => { try { const c = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)()), o = c.createOscillator(), g = c.createGain(); o.frequency.value = freq; g.gain.value = .0001; o.connect(g); g.connect(c.destination); o.start(); g.gain.exponentialRampToValueAtTime(vol, c.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + dur); o.stop(c.currentTime + dur + .05); } catch (e) { /* no audio */ } };
  const chime = () => [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, .5, .12), i * 110));
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }, del(k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } } };
  return { $, toast, fetchJSON, beep, chime, store };
})();
