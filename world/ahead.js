// While someone walks around, fetch what the two 3D games need, so opening one is mostly instant. One file at a time, at low priority,
// and not at all on data saver or a very slow connection.
import { LITE } from './real.js';
const S = LITE ? 1024 : 2048, town = n => [`town/${n}.bin`, `town/${n}-${S}.webp`, `town/${n}-lit-${S}.webp`], city = n => [`city/${n}.bin`, `city/${n}-${S}.webp`];
const CITY = [['sydney', 'opera', 'bridge', 'sydneycbd'], ['cairo', 'pyramid', 'sphinx', 'mosque'], ['newyork', 'empire', 'chrysler', 'liberty', 'manhattan']];
export async function ahead(stop) {
  const c = navigator.connection; if (c && (c.saveData || /2g/.test(c.effectiveType))) return;
  const at = Math.min(2, Math.max(0, (window.NP.get('sleigh', null) || {}).open || 0)), [t, ...marks] = CITY[at];
  const list = ['/games/snowboard.js', '/world/toys.js', '/world/grumble.js', '/games/sleigh.js', '/world/cities.js', '/world/landmark.js', '/games/carols.js', ...[...town(t), ...marks.flatMap(city)].map(f => '/models/' + f)];
  for (const u of list) { if (stop()) return; try { await (await fetch(u, { priority: 'low' })).arrayBuffer(); } catch (e) { return; } }
}
