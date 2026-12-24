// The walk: fly in over the North Pole, land in front of Santa's house, then walk wherever you like.
import { THREE, lerp, damp, smooth, clamp, canvas, tex } from './kit.js';
import { ground, buildSky, buildSnowfall, buildOutside, SLOPE, SLEIGH } from './outside.js';
import { buildHouse, STATIONS as GAMES } from './house.js';
import { buildWorkshop } from './workshop.js';
import { SHOPS } from './shops.js';
import { buildSanta } from './santa.js';
import { audio } from './audio.js';
import { LINES } from './lines.js';
import { skin } from './real.js';
import { ahead } from './ahead.js';
import { mat } from './kit.js';

const STATIONS = { ...GAMES, snowboard: SLOPE, sleigh: SLEIGH };
const NP = window.NP, $ = s => document.querySelector(s), params = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const store = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } } };

/* ---------- when does he leave? Midnight on Kiritimati, where Christmas starts: 10:00 UTC on December 24 ---------- */
function takeoff(now = Date.now()) {
  const y = new Date(now).getUTCFullYear(), go = Date.UTC(y, 11, 24, 10), home = Date.UTC(y, 11, 25, 12), left = (now > home ? Date.UTC(y + 1, 11, 24, 10) : go) - now;
  if (left <= 0) return { flying: true, board: 'On the way!', say: '' };
  const m = Math.ceil(left / 6e4), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mm = m % 60, pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  return { after: now > home, board: d ? `Takeoff in ${d}d ${h}h` : `Takeoff in ${h}h ${mm}m`, say: d ? `${pl(d, 'day')}${h ? ` and ${pl(h, 'hour')}` : ''}` : h ? `${pl(h, 'hour')}${mm ? ` and ${pl(mm, 'minute')}` : ''}` : pl(mm, 'minute') };
}

/* ---------- renderer ---------- */
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { document.body.className = 'no3d'; throw e; }
let ratio = Math.min(devicePixelRatio, touch ? 1.5 : 1.75); renderer.setPixelRatio(ratio); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; 
await Promise.race([Promise.all(['500', '700', '800'].map(w => document.fonts.load(`${w} 40px "Sansita Swashed"`))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});

const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x24375f, 26, 150);
const cam = new THREE.PerspectiveCamera(60, 1, .08, 420); cam.rotation.order = 'YXZ';
const sky = buildSky(), snow = buildSnowfall(touch ? 1800 : 3200); scene.add(sky, snow);
const skyN = scene.children.length, out = buildOutside(scene), outdoors = scene.children.slice(skyN).filter(o => o !== out.halos), house = buildHouse(scene, takeoff), santa = buildSanta(scene);
const hemi = new THREE.HemisphereLight(0x7f98c8, 0x2c3a58, 1.25); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xc9d8f2, 1.35); moon.position.set(-20, 27, 26); moon.target.position.set(0, 0, 2); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 90 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .05; moon.shadow.autoUpdate = false; moon.shadow.needsUpdate = true; house.lamp.shadow.autoUpdate = false; house.lamp.shadow.needsUpdate = true; scene.add(moon, moon.target);
const HO = [new THREE.Color(0x7f98c8), new THREE.Color(0x2c3a58)], HI = [new THREE.Color(0xffe9d2), new THREE.Color(0x5f4a3a)];

let pxNow = 900, baseFov = 66, zoomK = 0, fc = 0;
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; baseFov = w < h ? 78 : 66; cam.fov = baseFov; cam.updateProjectionMatrix(); const px = h * ratio / (2 * Math.tan(cam.fov * Math.PI / 360)); for (const m of [snow, out.halos, house.halosOut, house.halosIn]) m.material.uniforms.px.value = px; pxNow = px; }
addEventListener('resize', resize); resize();

/* ---------- state ---------- */
const EYE = 1.62, me = { x: 0, z: 12, yaw: 0, pitch: 0, vx: 0, vz: 0, bob: 0 }, keys = new Set(), stick = { x: 0, y: 0 };
let mode = 'title', film = 0, open = 0, wantDoor = false, inside = 0, auto = null, launching = null, launchT = 0, near = false, greeted = false, dismissed = false, T = 0, walked = 0;
const angle = a => Math.atan2(Math.sin(a), Math.cos(a)), yawTo = (x, z) => Math.atan2(-(x - me.x), -(z - me.z));

/* ---------- the opening film ---------- */
const path = new THREE.CatmullRomCurve3([[-15, 15, 74], [-7, 10.5, 60], [2, 5.2, 48], [1.1, 2.3, 36], [-.7, 1.8, 26], [.3, 1.66, 17.5], [0, EYE, 11.6]].map(p => new THREE.Vector3(...p)));
const gaze = new THREE.CatmullRomCurve3([[1, 8.2, 20], [2, 6.4, 14], [0, 4, 10], [-2.5, 2.4, 10], [2.2, 2.4, 6], [-.4, 2.8, 0], [0, 2.7, 0]].map(p => new THREE.Vector3(...p)));
const FILM = 13, P = new THREE.Vector3(), Gz = new THREE.Vector3();
function filmAt(u, drift) { path.getPoint(u, P); gaze.getPoint(u, Gz); if (drift) { P.x += Math.sin(T * .11) * 1.6; P.y += Math.sin(T * .16) * .4; } P.y = Math.max(P.y, ground(P.x, P.z) + 1.4); if (u > .4 && !calm) P.y += Math.sin(u * FILM * 6.4) * .025 * smooth(.4, .6, u); cam.position.copy(P); cam.lookAt(Gz); }
function begin() { if (mode !== 'title') return; mode = 'film'; film = 0; document.body.className = 'film'; $('#skip').focus({ preventScroll: true }); if (calm) land(); }
function land() { film = 1; filmAt(1); const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); Object.assign(me, { x: 0, z: path.getPoint(1).z, yaw: e.y, pitch: e.x, vx: 0, vz: 0 }); mode = 'walk'; document.body.className = 'walk'; store.set('np-seen', '1'); hint(touch ? 'Tap where you want to go. Drag to look around.' : 'Click where you want to go, or use the arrow keys. Drag to look around.'); }
function enterAt(x, z, yaw) { Object.assign(me, { x, z, yaw, pitch: -.02, vx: 0, vz: 0 }); inside = 1; mode = 'walk'; document.body.className = 'walk'; }

const comeBack = s => { s.armed = false; enterAt(...s.back, s.out ? s.yaw : Math.atan2(s.back[0], s.back[1] + 6.5)); if (s.out) inside = 0; };

/* ---------- walking ---------- */
const solids = [...out.solids, ...house.solids, [0, -6.5, .7], [1.4, -6.85, .72], [-1.65, -6.9, .95]], RAD = .32;
function collide() {
  if (inShop) return shop.collide(me, RAD);
  for (const [x, z, r] of solids) { const dx = me.x - x, dz = me.z - z, d = Math.hypot(dx, dz), m = r + RAD; if (d < m && d > 1e-4) { me.x = x + dx / d * m; me.z = z + dz / d * m; } }
  if (me.z > .5) { const far = me.z > 14 ? 16.5 : 13; me.x = clamp(me.x, -far, far); me.z = Math.min(me.z, 56); if (me.z < .75 && Math.abs(me.x) > .6) me.z = .75; if (Math.abs(Math.abs(me.x) - 1.55) < .6 && me.z < 1.3) me.z = 1.3; }
  else if (me.z > -.65) me.x = clamp(me.x, -.6, .6);
  else { me.x = clamp(me.x, -5.55, 5.55); me.z = Math.max(me.z, -9.1); if (me.x < -.95 && me.x > -1.45 && me.z > -1.7) me.x = -.95; }
}
function goTo(x, z, { look = null, then = null, via = [] } = {}) {
  if (mode !== 'walk') return; const pts = [...via], was = me.z < 0, will = z < 0; if (!inShop && was !== will) pts.push(...(will ? [[0, 1.7], [0, -1.5]] : [[0, -1.5], [0, 1.7]])); pts.push([x, z]); auto = { pts, look, then, stuck: 0, px: me.x, pz: me.z }; hint('');
}
const toStation = k => { shut(); const s = STATIONS[k]; goTo(s.spot[0], s.spot[1], { look: s.pos }); };
/* ---------- the elves' cottages: each door leads to a workshop of its own ---------- */
let inShop = false, shop = null, shopNear = null, leaving = null, turnedAway = 0; const visited = new Set();
const toShop = s => { const lamp = out.solids.some(([x, z, r]) => r === .3 && Math.abs(z - s.spot[1]) < .8), far = Math.hypot(me.x - s.spot[0], me.z - s.spot[1]) > 6; goTo(...s.spot, { via: far && me.z > 0 ? [[0, s.spot[1] + (lamp ? 1.4 : 0)]] : [], look: [s.x, 0, s.z], then: () => enterShop(s) }); };
const nextShop = () => { const d = s => Math.hypot(me.x - s.spot[0], me.z - s.spot[1]) + (visited.has(s.i) ? 100 : 0); toShop([...out.shops].sort((a, b) => d(a) - d(b))[0]); };
function cut(fn) { if (leaving) return; mode = 'cut'; leaving = true; auto = null; keys.clear(); NP.loading(inShop ? 'Back outside' : 'Opening the workshop', 'shop'); setTimeout(() => { fn(); me.vx = me.vz = 0; mode = 'walk'; leaving = null; prev = performance.now(); requestAnimationFrame(() => requestAnimationFrame(NP.loaded)); }, calm ? 60 : 460); }
function enterShop(s) { audio.door(); hint(''); cut(() => { shop.enter(s.i); visited.add(s.i); inShop = s; Object.assign(me, { x: .25, z: 2.1, yaw: .08, pitch: -.13, y: 0 }); cam.fov = baseFov; cam.updateProjectionMatrix(); const S = SHOPS[s.i]; $('#s-toy').textContent = S.button; document.body.classList.add('inshop', 'indoors'); $('#say').textContent = `${S.sign} workshop. Three elves are at work.`; shop.halos(pxNow); said2 = 0; }); }
function leaveShop() { hush2(); audio.door(); cut(() => { const s = inShop, yaw = s.ry + Math.PI; inShop = false; Object.assign(me, { x: s.spot[0], z: s.spot[1], yaw, pitch: 0, y: ground(...s.spot) }); document.body.classList.remove('inshop', 'indoors'); }); }
let said2 = 0; const hush2 = () => { $('#chat').hidden = true; document.body.classList.remove('talking'); };
function chat() { const S = SHOPS[inShop.i], [who, what] = S.says[said2++ % S.says.length]; $('#chat h2').textContent = who; $('#chat p').textContent = what; $('#chat').hidden = false; document.body.classList.add('talking'); shop.wave(S.elves.indexOf(who)); $('#say').textContent = `${who}: ${what}`; }
const playToy = () => { hush2(); goTo(-.75, 1.35, { look: [-1.9, 0, .15] }); shop.play(); audio.toy(SHOPS[inShop.i].toy); };
$('#s-elves').onclick = () => { goTo(.1, .45, { look: [0, 0, -1.7] }); chat(); }; $('#s-toy').onclick = playToy; $('#s-out').onclick = leaveShop; $('#c-more').onclick = chat; $('#c-bye').onclick = hush2;
const toSanta = () => { dismissed = false; if (Math.hypot(me.x, me.z + 6.5) < 2.1) talk(); else goTo(0, -4.75, { look: [0, 0, -6.5] }); };
function walk(dt) {
  let f = 0, r = 0, turn = 0; const k = (...a) => a.some(x => keys.has(x)); if (k('w', 'arrowup')) f++; if (k('s', 'arrowdown')) f--; if (k('d')) r++; if (k('a')) r--; if (k('arrowleft')) turn++; if (k('arrowright')) turn--;
  if (f || r || turn) auto = null; me.yaw += turn * 1.7 * dt; let tx = 0, tz = 0; const SP = keys.has('shift') ? 4.4 : 2.9;
  if (f || r) { const n = Math.hypot(f, r), s = Math.sin(me.yaw), c = Math.cos(me.yaw); tx = (-s * f + c * r) / n * SP; tz = (-c * f - s * r) / n * SP; }
  else if (auto) {
    if (!auto.done) { const [x, z] = auto.pts[0], dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz), last = auto.pts.length === 1; if (d < (last ? .12 : .35)) { auto.pts.shift(); if (!auto.pts.length) { auto.done = 1; } }
    else { const sp = Math.min(3.1, last ? .5 + d * 2.4 : 9); tx = dx / d * sp; tz = dz / d * sp; if (!drag) { const goal = last && auto.look && d < 1.6 ? yawTo(auto.look[0], auto.look[2]) : Math.atan2(-dx, -dz); me.yaw += angle(goal - me.yaw) * (1 - Math.exp(-3.6 * dt)); me.pitch = damp(me.pitch, 0, 2.5, dt); } } }
    if (auto.done) { const goal = auto.look ? yawTo(auto.look[0], auto.look[2]) : me.yaw, a = angle(goal - me.yaw); me.yaw += a * (1 - Math.exp(-5 * dt)); if (Math.abs(a) < .03) { const t = auto.then; auto = null; t && t(); } }
    else { auto.clock = (auto.clock || 0) + dt; if (auto.clock > .8) { if (Math.hypot(me.x - auto.px, me.z - auto.pz) < .12) auto = null; else { auto.clock = 0; auto.px = me.x; auto.pz = me.z; } } }
  }
  me.vx = damp(me.vx, tx, 9, dt); me.vz = damp(me.vz, tz, 9, dt); const ox = me.x, oz = me.z; me.x += me.vx * dt; me.z += me.vz * dt; collide();
  const moved = Math.hypot(me.x - ox, me.z - oz), b = me.bob; me.bob += moved * 3.6; walked += moved; if (Math.floor(b / Math.PI) !== Math.floor(me.bob / Math.PI)) audio.step(!!inShop || me.z < 0); if (walked > 1.2) hint('');
  const fl = inShop || me.z < .3 ? 0 : Math.abs(me.x) < 1.6 && me.z < 1.5 ? .06 : ground(me.x, me.z); me.y = me.y === undefined ? fl : damp(me.y, fl, 12, dt);
  cam.position.set(me.x, me.y + (inShop ? 1.42 : EYE) + (calm ? 0 : Math.sin(me.bob) * .028), me.z); cam.rotation.set(me.pitch, me.yaw, 0);
  if (!launching && !inShop) for (const [k, s] of Object.entries(STATIONS)) { const d = Math.hypot(me.x - s.spot[0], me.z - s.spot[1]); s.mat.emissiveIntensity = .08 + smooth(3.5, .8, d) * .5 + Math.sin(T * 3) * .04; if (d > 1.6) s.armed = true; const past = auto && !auto.done && auto.pts.length && Math.hypot(auto.pts.at(-1)[0] - s.spot[0], auto.pts.at(-1)[1] - s.spot[1]) > .8; if (d < .8 && s.armed && !past && (me.z < 0) !== !!s.out) launch(k); }
}

/* ---------- a game opens: the camera leans into it, the page follows ---------- */
const from = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, toQ = new THREE.Quaternion(), M = new THREE.Matrix4(), E1 = new THREE.Vector3(), L1 = new THREE.Vector3();
function launch(k) { if (launching) return; shut(); auto = null; keys.clear(); launching = STATIONS[k]; launchT = 0; from.p.copy(cam.position); from.q.copy(cam.quaternion); E1.set(...launching.eye); L1.set(...launching.look); toQ.setFromRotationMatrix(M.lookAt(E1, L1, cam.up)); mode = 'launch'; document.body.className = 'launch'; $('#say').textContent = `Opening ${launching.name}`; audio.whoosh(); store.set('np-seen', '1'); }
function launchTick(dt) { launchT += dt; const u = smooth(0, calm ? .1 : 1.15, launchT); cam.position.lerpVectors(from.p, E1, u); cam.quaternion.slerpQuaternions(from.q, toQ, Math.min(1, u * 1.15)); if (launchT > (calm ? .1 : .7) && !launching.shown) { launching.shown = true; NP.loading(`Loading ${launching.name}`, launching.href.split('/').pop()); } if (launchT > (calm ? .4 : 1.05) && !launching.gone) { launching.gone = true; location.href = launching.href; } }

/* ---------- talking to Santa ---------- */
const again = params.has('from'); let typing = 0, met = false;
const ASK = [['route', 'Where do you fly first?'], ['sack', 'What’s in the sack?'], ['list', 'Am I on the nice list?']]; let asked = new Set(), said = 0;
function talk(key = 'hello') {
  if (key === 'hello') { santa.greet(); greeted = true; asked = new Set(); } else asked.add(key); document.body.classList.add('talking'); $('#talk').hidden = false;
  if (key === 'hello' && again && !met) key = 'back'; met = true; const text = LINES[key].text, el = $('#line'); $('#say').textContent = `Santa: ${text}`; clearInterval(typing); let i = 0; el.innerHTML = '<span></span><i></i>'; const [a, b] = el.children, put = () => { a.textContent = text.slice(0, i); b.textContent = text.slice(i); };
  const id = ++said, secs = audio.say(`/voice/${key}.mp3`, () => { if (id === said) santa.talking = 0; }); const end = () => { clearInterval(typing); typing = 0; i = text.length; put(); if (!secs) santa.talking = 0; }; el.onclick = end; santa.talking = 1; if (calm) end(); else { put(); typing = setInterval(() => { i += 1; put();  if (i >= text.length) end(); }, secs ? Math.min(62, secs * 930 / text.length) : 30); }
  const box = $('#asks'); box.innerHTML = ''; for (const [k, q] of ASK) if (!asked.has(k)) { const b = document.createElement('button'); b.className = 'ask'; b.textContent = q; b.onclick = () => talk(k); box.appendChild(b); }
}
function shut(byHand) { if (byHand === true) dismissed = true; clearInterval(typing); said++; audio.hush(); santa.talking = 0; $('#talk').hidden = true; document.body.classList.remove('talking'); }
$('#bye').onclick = () => shut(true); $('#t-pict').onclick = () => toStation('pictionary'); $('#t-jeo').onclick = () => toStation('jeopardy'); $('#t-snow').onclick = () => toStation('snowboard'); $('#t-sleigh').onclick = () => toStation('sleigh');

/* ---------- input ---------- */
let hintT; function hint(t) { const h = $('#hint'); clearTimeout(hintT); if (t) { h.textContent = t; h.classList.add('on'); hintT = setTimeout(() => h.classList.remove('on'), 9000); } else h.classList.remove('on'); }
let drag = null; const view = $('#view'), ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const mk = (w, h, d, x, y, z, go) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.visible = false; m.position.set(x, y, z); m.updateMatrixWorld(); m.userData.go = go; return m; };
const pSanta = mk(1.4, 2.4, 1.2, 0, 1.2, -6.5, 'santa'), pHouse = mk(15, 8, 10, 0, 4, -5, 'house'), pOut = [pHouse, mk(2, 2.4, 2, SLOPE.pos[0], 1.2, SLOPE.pos[2], 'snowboard'), mk(2.6, 2.4, 2.4, SLEIGH.pos[0], 1.2, SLEIGH.pos[2], 'sleigh'), mk(2.4, 2.8, 2.4, SLEIGH.pos[0] + 2.8, 1.4, SLEIGH.pos[2] + 2, 'sleigh'), ...out.shops.map(s => mk(3.2 * s.s, 4, 3.2 * s.s, s.x, 2 + ground(s.x, s.z), s.z, s))];
const ringTex = tex(canvas(128, 128, (g) => { g.strokeStyle = '#ffd98c'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke(); })), ring = new THREE.Mesh(new THREE.PlaneGeometry(.75, .75), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, opacity: 0 })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 2; scene.add(ring);
function aim(e) { v2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(v2, cam); const hit = ray.intersectObjects(inShop ? shop.proxies : me.z < .2 ? [...house.proxies, pSanta] : pOut, false)[0]; if (hit) return { go: hit.object.userData.go }; const p = ray.ray.intersectPlane(flat, new THREE.Vector3()); return p && p.distanceTo(cam.position) < 30 ? { p } : null; }
function tap(e) {
  const a = aim(e); if (!a) return; if (inShop) { if (a.go === 'toy') return playToy(); if (a.go === 'elves') return $('#s-elves').onclick(); if (a.go === 'out') return leaveShop(); if (a.p) { a.p.x = clamp(a.p.x, -3.1, 3.1); a.p.z = clamp(a.p.z, -.3, 2.3); goTo(a.p.x, a.p.z); } return; } if (a.go && a.go.sign) return toShop(a.go); if (a.go === 'santa') return toSanta(); if (a.go === 'house') return goTo(0, -1.35, { look: [0, 0, -6.5] }); if (a.go) return toStation(a.go);
  if (me.z < 0) { if (a.p.z > .1) return; a.p.x = clamp(a.p.x, -5.4, 5.4); a.p.z = clamp(a.p.z, -9, -.8); } ring.position.set(a.p.x, (a.p.z < 0 ? .03 : ground(a.p.x, a.p.z) + .06), a.p.z); ring.material.opacity = 1; goTo(a.p.x, a.p.z);
}
view.addEventListener('pointerdown', e => { if (mode !== 'walk') return; drag = { x: e.clientX, y: e.clientY, d: 0, id: e.pointerId }; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', e => { if (mode !== 'walk') return; if (!drag) { if (e.pointerType === 'mouse') { const a = aim(e); view.style.cursor = a && a.go ? 'pointer' : 'grab'; } return; } if (e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.d += Math.hypot(dx, dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.d > 7) { view.style.cursor = 'grabbing'; const k = touch ? .0052 : .0036; me.yaw += dx * k; me.pitch = clamp(me.pitch + dy * k, -.9, .9); } });
view.addEventListener('pointerup', e => { if (!drag || e.pointerId !== drag.id) return; const d = drag.d; drag = null; view.style.cursor = 'grab'; if (d <= 7) tap(e); }); view.addEventListener('pointercancel', () => { drag = null; });
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === 'escape') { if (mode === 'film') land(); else if (!$('#talk').hidden) shut(true); else if (!$('#chat').hidden) hush2(); else if (inShop && mode === 'walk') leaveShop(); return; } if (mode !== 'walk') return; if (k.startsWith('arrow')) e.preventDefault(); if (k === 'e') { if (inShop) chat(); else if (inside > .5) toSanta(); else if (shopNear) toShop(shopNear); } keys.add(k); }); addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
const who = () => { const w = $('#who'); w.hidden = !NP.name; if (NP.name) { w.textContent = `Welcome back, ${NP.name}. `; const b = document.createElement('button'); b.textContent = 'Not you?'; b.onclick = async () => { if (!confirm(`Sign out ${NP.name}? Your scores will be back when you sign in with the same email.`)) return; await NP.leave(); who(); await NP.need(); who(); }; w.appendChild(b); } }; NP.ready.then(who);
$('#go').onclick = async () => { if (store.get('np-mute') !== '1') setSound(true); await NP.need(); begin(); }; $('#skip').onclick = land;
$('#n-in').onclick = () => goTo(0, -1.35, { look: [0, 0, -6.5] }); $('#n-pict').onclick = () => toStation('pictionary'); $('#n-jeo').onclick = () => toStation('jeopardy'); $('#n-santa').onclick = toSanta; $('#n-shops').onclick = nextShop; $('#n-snow').onclick = () => toStation('snowboard'); $('#n-sleigh').onclick = () => toStation('sleigh'); $('#n-door').onclick = () => shopNear && toShop(shopNear); $('#n-out').onclick = () => goTo(0, 6.2, { look: [0, 0, 30] });
function setSound(v) { audio.set(v); $('#sound').setAttribute('aria-pressed', v); $('#sound').title = v ? 'Turn sound off' : 'Turn sound on'; } $('#sound').onclick = () => { setSound(!audio.on); store.set('np-mute', audio.on ? '0' : '1'); }; document.addEventListener('visibilitychange', () => audio.hidden(document.hidden));
addEventListener('pageshow', e => { if (e.persisted) { const s = launching; launching = null; if (s) { s.gone = s.shown = false; comeBack(s); } } });

/* ---------- each frame ---------- */
function frame(dt) {
  T += dt; if (mode === 'title') filmAt(0, !calm); else if (mode === 'film') { film = Math.min(1, film + dt / FILM); const u = film; filmAt(u < .5 ? lerp(u, smooth(0, 1, u), .7) : lerp(u, smooth(0, 1, u), .7), false); if (film >= 1) land(); } else if (mode === 'walk') walk(dt); else if (mode === 'launch') launchTick(dt);
  if (inShop) { shop.tick(T, dt, cam.position, !$('#chat').hidden); audio.tick(1); renderer.render(shop.scene, cam); return; }
  { let b = null, bd = 3.1; if (mode === 'walk' && me.z > 8) for (const s of out.shops) { const d = Math.hypot(me.x - s.spot[0], me.z - s.spot[1]); if (d < bd) { bd = d; b = s; } } if (b !== shopNear) { shopNear = b; if (b) $('#n-door').textContent = `Step inside: ${b.sign}`; document.body.classList.toggle('atdoor', !!b); } }
  const c = cam.position, dd = Math.hypot(c.x, c.z), want = mode !== 'title' && mode !== 'film' && (dd < 4.2 || auto && auto.pts.length > 1 && dd < 6); if (want !== wantDoor) { wantDoor = want; if (mode === 'walk') audio.door(); } open = damp(open, want ? 1 : 0, 4.5, dt); house.door.rotation.y = open * 1.72;
  const ins = Math.abs(c.x) < 6.6 && c.z > -10.6 ? smooth(1.0, -1.4, c.z) : 0; if (Math.abs(ins - inside) > .001) inside = ins; document.body.classList.toggle('indoors', inside > .5);
  hemi.color.copy(HO[0]).lerp(HI[0], inside); hemi.groundColor.copy(HO[1]).lerp(HI[1], inside); hemi.intensity = lerp(.95, .85, inside); out.halos.visible = inside < .95; house.halosIn.visible = inside > .02 || open > .05;
  const ds = Math.hypot(c.x, c.z + 6.5), n = mode === 'walk' && inside > .5 && ds < 2.75; if (n && !near && !dismissed && !(auto && auto.pts.length && ds > 2.6 && auto.look !== null && auto.look[0] !== 0)) talk(); if (!n && near && ds > 3.0) { shut(); dismissed = false; } if (n || ds > 3.0) near = n;
  santa.tick(T, dt, c, inside > .5 && ds < 3.3, audio.level()); const zoom = !$('#talk').hidden && mode === 'walk'; zoomK = damp(zoomK, zoom ? 1 : 0, 2.6, dt); const fv = lerp(baseFov, innerWidth < innerHeight ? 46 : 33, zoomK); if (Math.abs(fv - cam.fov) > .01) { cam.fov = fv; cam.updateProjectionMatrix(); } if (zoom && !drag && !keys.size && !auto) { const wx = innerWidth < innerHeight ? 0 : 0; me.pitch = damp(me.pitch, innerWidth < innerHeight ? -.1 : -.115, 2.2, dt); me.yaw += angle(yawTo(wx, -6.5) - me.yaw) * (1 - Math.exp(-2.2 * dt)); } const seen = inside > .01 || open > .02; if (santa.root.visible !== seen) santa.root.visible = seen; for (const o of outdoors) o.visible = inside < .995 || open > .02; if (inside > .3 && ++fc % (touch ? 5 : 2) === 0) house.lamp.shadow.needsUpdate = true; house.tick(T, dt, inside); audio.tick(inside);
  sky.position.set(c.x, 0, c.z); sky.material.uniforms.t.value = T; snow.material.uniforms.t.value = T; snow.material.uniforms.eye.value.copy(c); for (const h of [out.halos, house.halosOut, house.halosIn]) h.material.uniforms.t.value = T; ring.material.opacity = damp(ring.material.opacity, 0, auto ? .8 : 6, dt);
  renderer.render(scene, cam);
}
if (again && STATIONS[params.get('from')]) { comeBack(STATIONS[params.get('from')]); history.replaceState(null, '', '/'); if (store.get('np-mute') === '0') addEventListener('pointerdown', () => setSound(true), { once: true }); }
// a photograph of the room, taken from where Santa stands, for leather, brass, baubles and eyes to reflect
{ const pm = new THREE.PMREMGenerator(renderer); santa.root.visible = false; const env = pm.fromScene(scene, .02, .1, 60, { size: 128, position: new THREE.Vector3(0, 1.7, -4.6) }).texture; santa.root.visible = true; for (const m of [mat.shiny, ...Object.values(skin)]) { m.envMap = env; m.envMapIntensity = m === skin.brass ? 1.3 : m === skin.leather ? .22 : m === skin.velvet || m === skin.flesh ? .35 : .6; m.needsUpdate = true; } santa.root.traverse(o => { if (o.material && o.material.isMeshPhysicalMaterial && !o.material.envMap) { o.material.envMap = env; o.material.envMapIntensity = .8; } }); pm.dispose(); }
await Promise.race([out.ready, new Promise(r => setTimeout(r, 12000))]); shop = buildWorkshop(mat.shiny.envMap); frame(0); if (mode === 'title') document.body.className = 'title'; NP.loaded(); santa.ready.catch(() => {}).then(() => NP.ready).then(() => setTimeout(ahead, 1500, () => !!launching));
// slow machines get fewer pixels, not fewer frames
let prev = performance.now(), slow = 0, seen = 0; const loop = now => { const raw = (now - prev) / 1000; prev = now; if (!document.hidden && raw < .5) { seen++; if (raw > .028) slow++; if (seen === 90) { if (slow > 55 && ratio > .8) { ratio = Math.max(.75, ratio * .8); renderer.setPixelRatio(ratio); resize(); } slow = seen = 0; } } frame(Math.min(raw, .05)); requestAnimationFrame(loop); }; if (!params.has('still')) requestAnimationFrame(loop);
window.__np = { shop, enterShop, leaveShop, chat, playToy, out, santa, scene, me, frame, begin, land, enterAt, goTo, toStation, toSanta, talk, cam, renderer, get mode() { return mode; }, get inside() { return inside; }, get inShop() { return inShop; }, get ratio() { return ratio; }, setFilm(u) { mode = 'film'; film = u; }, takeoff };
