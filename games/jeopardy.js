// Christmas Jeopardy, host's screen. The board, the clue, the points, all on one page; the game lives in the player's session
// so a reload (or a kicked cable) loses nothing.
(async () => {
  await window.NP.need();
  const { $, toast, beep, chime } = window.G;
  const SETS = window.JEOPARDY.sets, KEY = 'jeopardy', PLAYED = 'jeopardy-played';
  let CATS = SETS[0].categories, setIx = 0;   // the question set in play: each new game takes the next one
  let S = null, open = null;                              // S: the saved game; open: the clue on screen
  const save = () => NP.set(KEY, S);
  const load = () => NP.get(KEY, null);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- setup ---------- */
  let n = 3;
  function names() {
    const box = $('#names'); const prev = [...box.querySelectorAll('input')].map(i => i.value); box.innerHTML = '';
    for (let i = 0; i < n; i++) { const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 24; inp.placeholder = `Team ${i + 1}`; inp.setAttribute('aria-label', `Team ${i + 1} name`); inp.value = prev[i] || ''; box.appendChild(inp); }
  }
  for (const b of document.querySelectorAll('#nteams .choice')) b.addEventListener('click', () => { n = +b.dataset.n; for (const x of document.querySelectorAll('#nteams .choice')) x.classList.toggle('on', x === b); names(); });
  names();
  // the sets: the same board, fresh questions each game; the next unplayed set is up, the host can skip ahead
  const played = () => NP.get(PLAYED, []);
  function pickSet() { let done = played(); if (done.length >= SETS.length) { NP.set(PLAYED, []); done = []; } const ix = SETS.findIndex((_, i) => !done.includes(i)); setIx = ix < 0 ? 0 : ix; CATS = SETS[setIx].categories; setLine(); }
  function setLine() { $('#setline').textContent = `Question set ${setIx + 1} of ${SETS.length}${played().includes(setIx) ? ', already played' : ''}.`; }
  $('#nextset').addEventListener('click', () => { setIx = (setIx + 1) % SETS.length; CATS = SETS[setIx].categories; setLine(); });
  pickSet();
  $('#begin').addEventListener('click', () => {
    const teams = [...document.querySelectorAll('#names input')].map((i, k) => ({ name: i.value.trim() || `Team ${k + 1}`, score: 0 }));
    const dd = []; if ($('#dd').checked) { const all = []; CATS.forEach((c, ci) => c.clues.forEach((_, vi) => { if (vi > 0) all.push(`${ci}-${vi}`); })); while (dd.length < 2 && all.length) dd.push(all.splice(Math.floor(Math.random() * all.length), 1)[0]); }
    S = { teams, used: [], dd, log: [], set: setIx, startedAt: Date.now() }; save();
    NP.set(PLAYED, [...new Set([...played(), setIx])]); board();
  });

  /* ---------- the board ---------- */
  function board() {
    $('#setup').hidden = true; $('#game').hidden = false;
    setIx = SETS[S.set] ? S.set : 0; CATS = SETS[setIx].categories;
    const b = $('#board'); b.innerHTML = '';
    for (const c of CATS) { const h = document.createElement('div'); h.className = 'cat'; h.textContent = c.name; b.appendChild(h); }
    for (let vi = 0; vi < 5; vi++) for (let ci = 0; ci < CATS.length; ci++) {
      const clue = CATS[ci].clues[vi], key = `${ci}-${vi}`, t = document.createElement('button'); t.type = 'button'; t.className = 'tile' + (S.used.includes(key) ? ' used' : ''); t.textContent = clue.value; t.dataset.key = key; t.setAttribute('aria-label', `${CATS[ci].name} for ${clue.value}`); t.disabled = S.used.includes(key);
      t.addEventListener('click', () => show(ci, vi)); b.appendChild(t);
    }
    scores();
  }
  function scores() {
    const box = $('#scores'); box.innerHTML = ''; const top = Math.max(...S.teams.map(t => t.score));
    S.teams.forEach((t, i) => {
      const d = document.createElement('div'); d.className = 'score' + (t.score === top && S.teams.filter(x => x.score === top).length === 1 ? ' lead' : '');
      d.innerHTML = `<b>${esc(t.name)}</b><button class="pts${t.score < 0 ? ' neg' : ''}" title="Click to correct">${t.score}</button>`;
      d.querySelector('.pts').addEventListener('click', () => { const v = window.prompt(`Set ${t.name}'s score`, t.score); if (v === null || v.trim() === '' || isNaN(+v)) return; S.log.push({ team: i, delta: +v - t.score, note: 'correction' }); t.score = +v; save(); scores(); });
      box.appendChild(d);
    });
    const over = S.used.length === CATS.length * 5, win = S.teams.filter(t => t.score === top).map(t => t.name), f = $('#final'); f.hidden = !over; if (over) f.textContent = win.length > 1 ? `It’s a tie between ${win.join(' and ')}!` : `First place: ${win[0]}, with ${top}!`;
  }

  /* ---------- a clue ---------- */
  function show(ci, vi) {
    const key = `${ci}-${vi}`; if (S.used.includes(key)) return;
    const clue = CATS[ci].clues[vi]; open = { ci, vi, key, clue, scored: new Set(), wager: 0, ddTeam: null, revealed: false };
    $('#clue-cat').textContent = `${CATS[ci].name}, ${clue.value}`; $('#clue-q').textContent = clue.q; $('#clue-a').textContent = ''; $('#reveal').disabled = false; $('#reveal').textContent = 'Show the answer';
    const isDD = S.dd.includes(key); $('#dd-box').hidden = !isDD; $('#clue-body').hidden = isDD;
    if (isDD) { beep(880, .12); setTimeout(() => beep(1100, .18), 150); const tb = $('#dd-teams'); tb.innerHTML = ''; S.teams.forEach((t, i) => { const b = document.createElement('button'); b.className = 'choice' + (i === 0 ? ' on' : ''); b.textContent = t.name; b.addEventListener('click', () => { open.ddTeam = i; for (const x of tb.children) x.classList.toggle('on', x === b); $('#wager').max = Math.max(S.teams[i].score, 1000); }); tb.appendChild(b); }); open.ddTeam = 0; $('#wager').max = Math.max(S.teams[0].score, 1000); $('#wager').value = Math.min(500, Math.max(S.teams[0].score, 1000)); }
    teamRow(); $('#clue').hidden = false; (isDD ? $('#wager') : $('#reveal')).focus();
  }
  $('#dd-go').addEventListener('click', () => { const w = Math.max(0, Math.min(+$('#wager').value || 0, Math.max(S.teams[open.ddTeam].score, 1000))); open.wager = w; open.dd = true; $('#clue-cat').textContent = `${CATS[open.ci].name}. ${S.teams[open.ddTeam].name} wagers ${w}`; $('#dd-box').hidden = true; $('#clue-body').hidden = false; teamRow(); });
  function teamRow() {
    const row = $('#clue-teams'); row.innerHTML = '';
    S.teams.forEach((t, i) => {
      if (open.dd && i !== open.ddTeam) return;                        // a Daily Double is one team's alone
      const d = document.createElement('div'); d.className = 'team' + (open.scored.has(i) ? ' scored' : ''); d.innerHTML = `<b>${esc(t.name)}</b><div class="pm"><button class="plus">+${open.dd ? open.wager : open.clue.value}</button><button class="minus">−${open.dd ? open.wager : open.clue.value}</button></div>`;
      d.querySelector('.plus').addEventListener('click', () => award(i, 1)); d.querySelector('.minus').addEventListener('click', () => award(i, -1)); row.appendChild(d);
    });
  }
  function award(i, sign) {
    if (!open) return; if (open.scored.has(i)) { toast(`${S.teams[i].name} already scored on this clue (undo first).`); return; }
    const v = (open.dd ? open.wager : open.clue.value) * sign; S.teams[i].score += v; open.scored.add(i); S.log.push({ team: i, delta: v, key: open.key }); save(); scores(); teamRow(); beep(sign > 0 ? 740 : 240, .12);
    if (sign > 0 && !open.revealed) reveal();
  }
  function reveal() { if (!open) return; open.revealed = true; $('#clue-a').textContent = open.clue.a; $('#reveal').disabled = true; $('#reveal').textContent = 'Answer shown'; }
  function close() { if (!open) return; if (!S.used.includes(open.key)) { S.used.push(open.key); save(); } const t = document.querySelector(`.tile[data-key="${open.key}"]`); if (t) { t.classList.add('used'); t.disabled = true; } open = null; $('#clue').hidden = true; scores(); if (S.used.length === CATS.length * 5) chime(); }
  $('#reveal').addEventListener('click', reveal); $('#close').addEventListener('click', close);
  $('#undo').addEventListener('click', () => { const last = S.log.pop(); if (!last) return toast('Nothing to undo.'); S.teams[last.team].score -= last.delta; if (open && last.key === open.key) open.scored.delete(last.team); save(); scores(); if (open) teamRow(); toast(`Undid ${last.delta > 0 ? '+' : ''}${last.delta} for ${S.teams[last.team].name}.`); });
  $('#newgame').addEventListener('click', () => { if (!window.confirm('Start a new game? Scores and the board will be cleared.')) return; NP.set(KEY, null); S = null; open = null; $('#clue').hidden = true; $('#game').hidden = true; $('#setup').hidden = false; pickSet(); });
  $('#full').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => toast('Fullscreen is not allowed here; use the browser menu.')); });
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (!open) return;
    if (e.key === 'Escape') close(); else if (e.key.toLowerCase() === 'r' && (!S.dd.includes(open.key) || open.dd)) reveal();
    else if (/^[1-6]$/.test(e.key) || (e.shiftKey && /^[!@#$%^]$/.test(e.key))) { const i = e.shiftKey ? '!@#$%^'.indexOf(e.key) : +e.key - 1; if (i >= 0 && i < S.teams.length && (!S.dd.includes(open.key) || open.dd && i === open.ddTeam)) award(i, e.shiftKey ? -1 : 1); }
  });

  const saved = load(); if (saved && saved.teams && SETS[saved.set]) { S = saved; board(); toast('Picked up where you left off.'); }
})();
