// Everything but Santa's voice is synthesised here: wind outside, a crackling hearth inside, a music box, footsteps.
// Tunes are public domain: Jingle Bells (1857) and Silent Night (1818).
const N = { G3: 196, A3: 220, B3: 246.9, C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784 };
const JB = 'E4 1 E4 1 E4 2 E4 1 E4 1 E4 2 E4 1 G4 1 C4 1.5 D4 .5 E4 4 F4 1 F4 1 F4 1.5 F4 .5 F4 1 E4 1 E4 1 E4 1 E4 1 D4 1 D4 1 E4 1 D4 2 G4 2 E4 1 E4 1 E4 2 E4 1 E4 1 E4 2 E4 1 G4 1 C4 1.5 D4 .5 E4 4 F4 1 F4 1 F4 1 F4 1 F4 1 E4 1 E4 1 E4 1 G4 1 G4 1 F4 1 D4 1 C4 4';
const SN = 'G4 1.5 A4 .5 G4 1 E4 3 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 B4 3 C5 2 C5 1 G4 3 A4 2 A4 1 C5 1.5 B4 .5 A4 1 G4 1.5 A4 .5 G4 1 E4 3 A4 2 A4 1 C5 1.5 B4 .5 A4 1 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 F5 1.5 D5 .5 B4 1 C5 3 E5 3 C5 1.5 G4 .5 E4 1 G4 1.5 F4 .5 D4 1 C4 5';
const tune = (s, beat) => { const p = s.split(' '), o = []; for (let i = 0; i < p.length; i += 2) o.push([N[p[i]], +p[i + 1] * beat]); return o; };
const TUNES = [tune(JB, .36), tune(SN, .5)];

const SECS = { hello: 31.7, back: 6.96, route: 18.5, sack: 10.1, list: 12.1 }, wave = new Uint8Array(512); let voice = null, ear = null;
let c, out, wind, hearth, music, noiseBuf, on = false, inside = 0, next = 0, ti = 0, ni = 0;
function noise(loop) { const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = loop; return s; }
function init() {
  c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); out.gain.value = 0; out.connect(c.destination);
  noiseBuf = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const layer = (type, f, q) => { const s = noise(true), b = c.createBiquadFilter(), g = c.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return { b, g }; };
  wind = layer('bandpass', 420, 1.1); hearth = layer('lowpass', 260, .4); music = c.createGain(); music.gain.value = .05; music.connect(out);
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .09; lg.gain.value = 170; lfo.connect(lg); lg.connect(wind.b.frequency); lfo.start();
}
function pluck(f, t, dur) { for (const [m, v] of [[2, .5], [4, .16], [6.01, .05]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + Math.max(.7, dur * 1.6)); o.connect(g); g.connect(music); o.start(t); o.stop(t + Math.max(.75, dur * 1.7)); } }
const burst = (f, q, vol, dur) => { if (!on) return; const s = noise(false), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 2, dur); };

export const audio = {
  get on() { return on; },
  set(v) { if (v && !c) { try { init(); } catch (e) { return; } } if (!c) return; on = v; if (v) { c.resume(); next = Math.max(next, c.currentTime + .4); } out.gain.setTargetAtTime(v ? .9 : 0, c.currentTime, .25); },
  hidden(h) { if (c && on) h ? c.suspend() : c.resume(); },
  step(indoors) { indoors ? burst(170 + Math.random() * 40, 2, .22, .09) : (burst(1500 + Math.random() * 500, .8, .07, .13), setTimeout(() => burst(900, .9, .05, .1), 45)); },
  door() { burst(240, 6, .3, .35); }, whoosh() { burst(700, .6, .25, .9); },
  // each toy has its own little noise
  toy(kind) { if (!on) return; const at = c.currentTime + .1, bell = (f, d, v = .16, type = 'sine') => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at + d); g.gain.linearRampToValueAtTime(v, at + d + .02); g.gain.exponentialRampToValueAtTime(.0005, at + d + .4); o.connect(g); g.connect(out); o.start(at + d); o.stop(at + d + .45); };
    if (kind === 'train') for (const d of [0, .45]) { bell(660, d, .08, 'triangle'); bell(830, d, .07, 'triangle'); } else if (kind === 'robot') for (let i = 0; i < 9; i++) bell(300 + (i * 173) % 700, i * .13, .05, 'square'); else if (kind === 'nut') for (let i = 0; i < 6; i++) setTimeout(() => burst(1300, 5, .3, .06), 150 + i * 190); else if (kind === 'horse') for (let i = 0; i < 8; i++) setTimeout(() => burst(i % 2 ? 620 : 480, 6, .3, .08), 120 + i * 210); else if (kind === 'plane') { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(60, at); o.frequency.linearRampToValueAtTime(135, at + 1); o.frequency.linearRampToValueAtTime(55, at + 5); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.05, at + .6); g.gain.linearRampToValueAtTime(0, at + 5); o.connect(g); g.connect(out); o.start(at); o.stop(at + 5.1); } else [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, i * .12, .11)); },
  // Santa's recorded lines; returns the clip's length in seconds, or 0 when sound is off
  say(src, done) { this.hush(); if (!on) return 0; voice = new Audio(src); const n = c.createMediaElementSource(voice); ear = ear || (() => { const a = c.createAnalyser(); a.fftSize = 512; a.smoothingTimeConstant = .35; const g = c.createGain(); g.gain.value = 1.15; a.connect(g); g.connect(out); return a; })(); n.connect(ear); voice.onended = () => { voice = null; done(); }; voice.onerror = () => { voice = null; done(); }; voice.play().catch(() => { voice = null; done(); }); return SECS[src.match(/(\w+)\.mp3/)[1]] || 8; },
  hush() { if (voice) { voice.onended = voice.onerror = null; voice.pause(); voice = null; } },
  level() { if (!voice || !ear) return -1; ear.getByteTimeDomainData(wave); let s = 0; for (const v of wave) s += (v - 128) ** 2; return Math.min(1, Math.sqrt(s / wave.length) / 26); },
  tick(ins) {
    if (!on || c.state !== 'running') return; inside = ins; const t = c.currentTime; wind.g.gain.setTargetAtTime(.10 * (1 - ins * .86), t, .3); hearth.g.gain.setTargetAtTime(.14 * ins, t, .3); music.gain.setTargetAtTime((.035 + .085 * ins) * (voice ? .3 : 1), t, .4);
    if (ins > .5 && Math.random() < .07) burst(1800 + Math.random() * 2400, 3, .05 + Math.random() * .09, .03);
    if (next < t - 1) next = t + .2; while (next < t + .4) { const [f, d] = TUNES[ti][ni]; pluck(f, next, d); next += d; if (++ni >= TUNES[ti].length) { ni = 0; ti = (ti + 1) % TUNES.length; next += 2.5; } }
  },
};
