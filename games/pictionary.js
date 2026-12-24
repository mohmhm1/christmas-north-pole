// A theme, a prompt nobody has drawn tonight, a private reveal, then the clock.
// What has been drawn belongs to the player's session, so strangers on the site never use up each other's prompts.
(async () => {
  await window.NP.need();
  const { $, toast, beep, chime, store } = window.G, THEMES = window.PICTIONARY.themes, KEY = 'pictionary', SECS = 'np-pict-secs';
  let used = new Set(NP.get(KEY, [])), theme = null, prompt = null, timer = null, left = 90, endsAt = 0, lock = null;
  const show = id => { for (const s of ['themes', 'pass', 'draw', 'timer']) $('#' + s).hidden = s !== id; $('#menu').hidden = id === 'themes'; scrollTo(0, 0); }, avail = t => t.prompts.filter(p => !used.has(p.id)), keep = () => NP.set(KEY, [...used]);
  function grid() {
    const g = $('#grid'); g.innerHTML = ''; let free = 0;
    for (const t of THEMES) { const n = avail(t).length; free += n; const c = document.createElement('button'); c.className = 'pot'; c.disabled = !n; c.style.setProperty('--c', t.color); c.innerHTML = `<small>${n ? `${n} left` : 'all drawn'}</small><b>${t.name}</b><span>${t.blurb}</span>`; c.onclick = () => pick(t); g.appendChild(c); }
    $('#pool').textContent = free ? `${free} things left to draw.` : 'Everything has been drawn. Put the drawings back to play again.';
  }
  const roll = (t, not) => { const a = avail(t).filter(p => !not || p.id !== not.id); return a.length ? a[Math.floor(Math.random() * a.length)] : null; };
  function pick(t) { theme = t; prompt = roll(t); if (!prompt) return toast('That theme is all drawn out.'); $('#pass-theme').textContent = t.name.toLowerCase(); show('pass'); }
  function reveal() { $('#word').textContent = prompt.text; $('#word').classList.toggle('long', prompt.text.length > 18); $('#ref-btn').hidden = !prompt.ref; show('draw'); }
  function got() { used.add(prompt.id); keep(); grid(); resetClock(); show('timer'); }
  $('#another').onclick = () => { const n = roll(theme, prompt); if (!n) return toast('That’s the only one left in this theme.'); prompt = n; reveal(); };
  async function reference() {
    const img = $('#ref-img'), cap = $('#ref-cap'), mine = prompt; $('#ref-word').textContent = prompt.text; img.hidden = true; img.removeAttribute('src'); cap.textContent = 'Finding a picture…'; $('#ref').hidden = false; $('#ref-close').focus();
    try { const j = await (await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(prompt.ref.replace(/ /g, '_'))}`)).json(); if (mine !== prompt) return; if (!j.thumbnail) throw 0; img.onload = () => { img.hidden = false; cap.textContent = 'From Wikipedia. Draw it your way.'; }; img.onerror = () => { cap.textContent = 'No picture for this one. Draw it from memory.'; }; img.src = j.thumbnail.source; } catch (e) { if (mine === prompt) cap.textContent = 'No picture for this one. Draw it from memory.'; }
  }
  function stop() { clearInterval(timer); timer = null; lock?.release?.().catch(() => {}); lock = null; }
  function resetClock() { stop(); left = store.get(SECS, 90); for (const b of document.querySelectorAll('#secs .choice')) { b.classList.toggle('on', +b.dataset.s === left); } $('#secs').hidden = false; $('#start').hidden = false; paint(); }
  function paint() { const c = $('#count'); c.textContent = left || 'Time’s up'; c.className = 'count' + (left === 0 ? ' done' : left <= 10 ? ' low' : ''); }
  function start() { if (timer) return; $('#start').hidden = $('#secs').hidden = true; beep(520, .1); endsAt = Date.now() + left * 1000; navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {}); timer = setInterval(() => { const n = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)); if (n === left) return; left = n; paint(); if (left <= 10 && left > 0) beep(left === 10 ? 660 : 440, .08, .1); if (!left) { stop(); chime(); navigator.vibrate?.([200, 100, 200]); } }, 100); }
  for (const b of document.querySelectorAll('#secs .choice')) b.onclick = () => { store.set(SECS, +b.dataset.s); resetClock(); };
  const pk = $('#peek'), say = pk.textContent, up = () => { pk.textContent = say; }; pk.onpointerdown = () => { pk.textContent = prompt.text; }; pk.onpointerup = pk.onpointerleave = pk.onpointercancel = up; pk.oncontextmenu = e => e.preventDefault(); pk.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); pk.textContent = prompt.text; } }; pk.onkeyup = up; pk.onblur = up;
  $('#reset').onclick = () => { if (!confirm('Put every drawing back?')) return; used = new Set(); keep(); grid(); toast('Every drawing is back.'); };
  const menu = () => { stop(); $('#ref').hidden = true; grid(); show('themes'); }; $('#menu').onclick = menu;
  $('#reveal').onclick = reveal; $('#pass-back').onclick = menu; $('#got').onclick = got; $('#ref-btn').onclick = reference; $('#ref-close').onclick = () => { $('#ref').hidden = true; }; addEventListener('keydown', e => { if (e.key === 'Escape') $('#ref').hidden = true; });
  $('#start').onclick = start; $('#done').onclick = menu; grid(); show('themes');
})();
