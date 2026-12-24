// Background carols, played live by the browser: music-box lead, soft harmony, bass and sleigh bells. No recordings.
// All public domain: Jingle Bells (1857), Deck the Halls (1862), We Wish You a Merry Christmas (traditional). Everything is in C.
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = n => 440 * Math.pow(2, (SEMI[n[0]] + (n[1] === '#' ? 1 : 0) + (+n.at(-1) + 1) * 12 - 69) / 12);
const CHORD = { C: ['C3', 'E4', 'G4', 'C5'], F: ['F2', 'F4', 'A4', 'C5'], G: ['G2', 'D4', 'G4', 'B4'], D: ['D3', 'D4', 'F#4', 'A4'], E: ['E2', 'E4', 'G#4', 'B4'], a: ['A2', 'E4', 'A4', 'C5'] };
const song = (beats, bpm, chords, text) => ({ beats, len: 60 / bpm, chords: chords.split(' '), bars: text.trim().split('|').map(b => { const p = b.trim().split(/\s+/), o = []; let at = 0; for (let i = 0; i < p.length; i += 2) { o.push([hz(p[i]), at, +p[i + 1]]); at += +p[i + 1]; } if (Math.abs(at - beats) > .01) console.warn('carol bar length', b, at); return o; }) });
export const SONGS = [
  song(4, 168, 'C C C F F G G C C C C F F G G C C C C C F C D G C C C C F C G C', `G4 1 E5 1 D5 1 C5 1|G4 3 G4 .5 G4 .5|G4 1 E5 1 D5 1 C5 1|A4 4|A4 1 F5 1 E5 1 D5 1|B4 4|G5 1 G5 1 F5 1 D5 1|E5 4|G4 1 E5 1 D5 1 C5 1|G4 4|G4 1 E5 1 D5 1 C5 1|A4 4|A4 1 F5 1 E5 1 D5 1|G5 1 G5 1 G5 1 G5 1|A5 1 G5 1 F5 1 D5 1|C5 2 G5 2|
    E5 1 E5 1 E5 2|E5 1 E5 1 E5 2|E5 1 G5 1 C5 1.5 D5 .5|E5 4|F5 1 F5 1 F5 1.5 F5 .5|F5 1 E5 1 E5 1 E5 .5 E5 .5|E5 1 D5 1 D5 1 E5 1|D5 2 G5 2|E5 1 E5 1 E5 2|E5 1 E5 1 E5 2|E5 1 G5 1 C5 1.5 D5 .5|E5 4|F5 1 F5 1 F5 1.5 F5 .5|F5 1 E5 1 E5 1 E5 .5 E5 .5|G5 1 G5 1 F5 1 D5 1|C5 4`),
  song(4, 148, 'C C G C C C G C G C G G C C F C', `G5 1.5 F5 .5 E5 1 D5 1|C5 1 D5 1 E5 1 C5 1|D5 .5 E5 .5 F5 .5 D5 .5 E5 1.5 D5 .5|C5 1 B4 1 C5 2|G5 1.5 F5 .5 E5 1 D5 1|C5 1 D5 1 E5 1 C5 1|D5 .5 E5 .5 F5 .5 D5 .5 E5 1.5 D5 .5|C5 1 B4 1 C5 2|
    D5 1.5 E5 .5 F5 1 D5 1|E5 1.5 F5 .5 G5 1 D5 1|E5 .5 F#5 .5 G5 1 A5 .5 B5 .5 C6 1|B5 1 A5 1 G5 2|G5 1.5 F5 .5 E5 1 D5 1|C5 1 D5 1 E5 1 C5 1|A5 .5 A5 .5 A5 .5 A5 .5 G5 1.5 F5 .5|E5 1 D5 1 C5 2`),
  song(3, 156, 'C F D G E a G C C G a G C C G C', `C5 1 C5 .5 D5 .5 C5 .5 B4 .5|A4 1 A4 1 A4 1|D5 1 D5 .5 E5 .5 D5 .5 C5 .5|B4 1 G4 1 G4 1|E5 1 E5 .5 F5 .5 E5 .5 D5 .5|C5 1 A4 1 G4 .5 G4 .5|A4 1 D5 1 B4 1|C5 2 G4 1|C5 1 C5 1 C5 1|B4 2 B4 1|C5 1 B4 1 A4 1|G4 2 D5 1|E5 1 D5 1 C5 1|G5 1 G4 1 G4 .5 G4 .5|A4 1 D5 1 B4 1|C5 2 G4 1`),
];
SONGS.forEach((s, i) => { if (s.bars.length !== s.chords.length) console.warn('carol', i, s.bars.length, s.chords.length); });

export function carols(ac, out) {
  const bus = ac.createGain(); bus.gain.value = 0; bus.connect(out); const hiss = ac.createBuffer(1, ac.sampleRate * .2, ac.sampleRate), d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const tone = (f, t, v, len, type = 'sine', rise = .006) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + rise); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .03); };
  const jingle = (t, v) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = 7600; f.Q.value = 2.2; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + .11); s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + .14); };
  let n = 0, bar = 0, next = 0, pass = 0;
  return { start(i) { n = i % SONGS.length; bar = pass = 0; next = ac.currentTime + .15; bus.gain.cancelScheduledValues(ac.currentTime); bus.gain.setTargetAtTime(1, ac.currentTime, .2); }, level(v) { bus.gain.setTargetAtTime(v, ac.currentTime, .4); }, get playing() { return [n, bar]; },
    tick() { if (!next || ac.state !== 'running') return; if (next < ac.currentTime - .5) next = ac.currentTime + .1; while (next < ac.currentTime + .5) { const s = SONGS[n], L = s.len, c = CHORD[s.chords[bar]].map(hz);
      for (const [f, at, len] of s.bars[bar]) { const t = next + at * L, l = Math.max(.5, len * L * 1.5); tone(f, t, .1, l); tone(f * 2, t, .055, l * .8); tone(f * 4, t, .016, l * .4); if (pass % 2) tone(f / 2, t, .03, len * L * 1.05, 'triangle', .02); }
      tone(c[0], next, .15, L * 1.6, 'triangle', .012); if (s.beats === 4) tone(c[0] * 1.5, next + 2 * L, .11, L * 1.6, 'triangle', .012);
      for (let b = 1; b < s.beats; b += s.beats === 4 ? 2 : 1) for (const f of c.slice(1)) tone(f, next + b * L, .026, L * .9, 'triangle', .015); for (const f of c.slice(1)) tone(f, next, .014, L * s.beats, 'sine', .12);
      for (let b = 0; b < s.beats * 2; b++) jingle(next + b * L / 2, b % 2 ? .035 : .085);
      next += L * s.beats; if (++bar >= s.bars.length) { bar = 0; if (++pass >= 2) { pass = 0; n = (n + 1) % SONGS.length; } } } } };
}
