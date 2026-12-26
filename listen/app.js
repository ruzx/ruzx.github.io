// "Listen to everything": one track from three games, so that it goes on with the screen off. Settings, preparing, player.
import { GAMES } from './games.js';

const KEY = 'listenall:prefs'; const PAUSE = { short: 0.7, normal: 1, long: 1.5 };
const app = document.getElementById('app'); const bar = document.getElementById('bar'); const audio = new Audio(); audio.preload = 'auto'; audio.preservesPitch = true;
let run = null; let busy = 0;
const h = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((x) => x != null)); return e; };
function prefs() {
  let p = {}; try { p = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* first visit */ }
  const known = (p.order || []).filter((k) => GAMES[k]);
  return { order: [...known, ...Object.keys(GAMES).filter((k) => !known.includes(k))], min: { ...Object.fromEntries(Object.entries(GAMES).map(([k, g]) => [k, g.minutes])), ...p.min }, pause: PAUSE[p.pause] ? p.pause : 'normal' };
}
const save = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private window */ } };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------- settings
function settings(message) {
  busy++; run = null; bar.style.width = 0; const P = prefs();
  const total = () => P.order.reduce((n, k) => n + P.min[k], 0);
  const go = h('button', { id: 'go', className: 'main big', onclick: () => prepare() }); const list = h('div');
  const label = () => { go.textContent = `▶ Listen · ${total()} min`; go.disabled = !total(); };
  const draw = () => {
    list.replaceChildren(...P.order.map((k, i) => {
      const name = GAMES[k].name; const pick = h('select', { ariaLabel: `Minutes: ${name}`, onchange: () => { P.min[k] = +pick.value; save(P); row.classList.toggle('off', !P.min[k]); label(); } }, ...[0, 5, 10, 15, 20, 30].map((n) => h('option', { value: n }, n ? `${n} min` : 'off')));
      pick.value = P.min[k]; const row = h('div', { className: 'row' + (P.min[k] ? '' : ' off') }, h('b', {}, name), pick,
        h('button', { ariaLabel: `Move up: ${name}`, disabled: !i, onclick: () => { P.order.splice(i - 1, 0, ...P.order.splice(i, 1)); save(P); draw(); } }, '↑'));
      row.dataset.game = k; return row;
    })); label();
  };
  const pause = h('select', { id: 'pause', onchange: () => { P.pause = pause.value; save(P); } }, ...Object.keys(PAUSE).map((x) => h('option', { value: x }, x))); pause.value = P.pause; draw();
  app.replaceChildren(h('h1', {}, '🎧 Listen to everything'), h('p', { className: 'muted' }, 'One track, in this order. It keeps playing when the screen is off.'), message ? h('p', { className: 'card', style: 'min-height:0' }, message) : null || '', list,
    h('label', { className: 'line' }, 'Pauses for speaking', pause), go,
    h('p', { className: 'muted small' }, 'On the phone: in Chrome, menu ⋮, then Install or Add to Home screen. After that, one tap on the icon starts the sound at once.'));
}

/** The browser did not allow sound without a tap: one big button over the page. */
function askTap(play) {
  document.querySelector('.tap')?.remove();
  const b = h('button', { className: 'tap', onclick: () => { b.remove(); play(); } }, h('span', {}, '▶'), 'Tap to start'); document.body.append(b); b.focus();
}
const blocked = (e) => e?.name === 'NotAllowedError';
const QUIET = (s) => { const n = Math.round(s / 0.024); const out = new Uint8Array(n * 144); for (let i = 0; i < n; i++) out.set([0xff, 0xf3, 0x64, 0xc4], i * 144); return out; };   // silent MP3 frames, the format of all three games

// ---------- preparing
async function prepare() {
  const my = ++busy; const P = prefs(); const list = P.order.filter((k) => P.min[k]); if (!list.length) { settings(); return; }
  audio.src = URL.createObjectURL(new Blob([QUIET(0.3)], { type: 'audio/mpeg' }));          // phones allow later sound if something was started by the tap
  const unlock = () => audio.play().catch((e) => { if (blocked(e) && my === busy && !run) askTap(unlock); }); unlock();
  const lines = Object.fromEntries(list.map((k) => [k, h('p', {}, '… ' + GAMES[k].name)]));
  app.replaceChildren(h('h1', {}, 'Preparing your track'), ...Object.values(lines), h('p', {}, h('button', { onclick: () => { document.querySelector('.tap')?.remove(); settings(); } }, 'Cancel')));
  const tracks = await Promise.all(list.map(async (k) => {
    try { const T = await GAMES[k].make(P.min[k], PAUSE[P.pause]); if (!T.segs.length) throw new Error('empty'); lines[k].textContent = '✓ ' + GAMES[k].name; return { ...T, k }; }
    catch (e) { console.warn('left out', k, e); lines[k].textContent = '– ' + GAMES[k].name + ': could not be loaded, left out'; return null; }
  }));
  if (my !== busy) return;
  document.querySelector('.tap')?.remove(); const good = tracks.filter(Boolean);
  if (!good.length) { settings('The recordings could not be loaded. Check the internet connection and try again.'); return; }
  const blobs = []; const segs = []; let t = 0;
  for (const [n, T] of good.entries()) {
    if (n) { blobs.push(QUIET(1.992)); segs[segs.length - 1].end = t += 1.992; }
    T.from = t; for (const s of T.segs) segs.push({ ...s, t: t + s.t, end: t + s.end, n });
    blobs.push(T.blob); t = segs[segs.length - 1].end;
  }
  player({ parts: good, segs, dur: t, blob: new Blob(blobs, { type: 'audio/mpeg' }), left: list.filter((k) => !good.some((T) => T.k === k)) });
}

// ---------- player
function player(T) {
  const { segs, parts } = T; const url = URL.createObjectURL(T.blob); const r = run = { T, i: 0, shown: '', heard: parts.map(() => new Set()), sec: parts.map(() => 0), over: false, at: 0 };
  const part = h('div', { className: 'part' }); const phase = h('div', { className: 'phase' }); const q = h('p', { className: 'q' }); const a = h('p', { className: 'a' }); const time = h('p', { className: 'mid muted' });
  const play = h('button', { className: 'main', id: 'play', onclick: toggle }, '▶');
  const chips = parts.map((x, n) => h('button', { onclick: () => seek(segs.findIndex((s) => s.n === n)) }, GAMES[x.k].name));
  app.replaceChildren(h('section', { className: 'card' }, part, phase, q, a), h('div', { className: 'ctl' }, h('button', { ariaLabel: 'Repeat', onclick: back }, '⏮'), play, h('button', { ariaLabel: 'Next', onclick: next }, '⏭')), time,
    h('div', { className: 'chips' }, ...chips), T.left.length ? h('p', { className: 'muted small mid' }, 'Left out, could not be loaded: ' + T.left.map((k) => GAMES[k].name).join(', ')) : '',
    h('p', { className: 'muted small mid' }, 'You can turn the screen off now. Next and previous on headphones or the lock screen skip or repeat.'), h('p', { className: 'mid' }, h('button', { id: 'finish', onclick: finish }, 'Finish')));
  const first = (i) => { while (i > 0 && !segs[i].first) i--; return i; };
  function seek(i) { audio.currentTime = segs[i].t + 0.003; update(); }
  function back() { const i = first(r.i); seek(audio.currentTime - segs[i].t < 1.5 && i ? first(i - 1) : i); }
  function next() { let i = r.i + 1; while (i < segs.length && !segs[i].first) i++; if (i < segs.length) seek(i); else finish(); }
  function resume() { if (r.paused && Date.now() - r.paused > 3000) audio.currentTime = Math.max(0, audio.currentTime - 0.8); audio.play().catch(() => {}); }      // Bluetooth needs a moment to wake up
  function toggle() { if (audio.paused) resume(); else audio.pause(); }
  function update() {
    if (r.over || run !== r) return;
    const now = audio.currentTime; let i = now < segs[r.i].t ? 0 : r.i; while (i < segs.length - 1 && now >= segs[i].end - 0.002) i++; r.i = i;
    const g = segs[i]; const want = ((g.quiet && segs[i + 1]) || g).slow ? 0.8 : 1; if (audio.playbackRate !== want) audio.playbackRate = want;
    const d = now - r.at; if (d > 0 && d < 2) r.sec[g.n] += d; r.at = now;
    const v = parts[g.n].view(g); if (g.item >= 0 && !v.hide) r.heard[g.n].add(g.item); else if (g.item >= 0 && parts[g.n].k === 'arrowlab' && g.phase === 'tell') r.heard[g.n].add(g.item);
    part.textContent = GAMES[parts[g.n].k].name; phase.textContent = v.phase || ''; q.textContent = v.q || ''; a.textContent = v.a || ''; a.classList.toggle('hide', !!v.hide); chips.forEach((c, n) => c.classList.toggle('on', n === g.n));
    time.textContent = `${mmss(now)} / ${mmss(T.dur)}`; bar.style.width = (100 * now) / T.dur + '%';
    if (!('mediaSession' in navigator)) return; const title = (v.hide ? v.q : v.a || v.q) || GAMES[parts[g.n].k].name;
    if (r.shown !== title && window.MediaMetadata) { r.shown = title; navigator.mediaSession.metadata = new MediaMetadata({ title, artist: GAMES[parts[g.n].k].name, artwork: [{ src: new URL('icons/icon-512.png', import.meta.url).href, sizes: '512x512', type: 'image/png' }] }); }
    try { navigator.mediaSession.setPositionState({ duration: T.dur, playbackRate: audio.playbackRate, position: Math.min(now, T.dur) }); } catch { /* not supported */ }
  }
  /** each game remembers what was heard, as if it had been played there */
  function note() { parts.forEach((x, n) => { if (r.heard[n].size) try { x.note(r.heard[n], r.sec[n]); r.sec[n] = 0; } catch (e) { console.warn('not saved', x.k, e); } }); }
  function finish() {
    if (r.over) return; note(); r.over = true; audio.pause(); clearInterval(r.tick); bar.style.width = '100%'; URL.revokeObjectURL(url);
    app.replaceChildren(h('h1', {}, '🎧 Finished'), h('p', {}, `You listened for ${Math.max(1, Math.round(r.total / 60))} min. Each game remembers what you heard.`), h('button', { className: 'main big', onclick: prepare }, '▶ Another one'), h('p', { className: 'mid' }, h('button', { onclick: () => settings() }, 'Order and minutes')));
  }
  r.total = 0; r.note = note;
  audio.onplay = () => { play.textContent = '⏸'; play.ariaLabel = 'Pause'; clearInterval(r.tick); let was = Date.now(); r.tick = setInterval(() => { r.total += (Date.now() - was) / 1000; was = Date.now(); update(); }, 150); };
  audio.onpause = () => { play.textContent = '▶'; play.ariaLabel = 'Play'; clearInterval(r.tick); r.paused = Date.now(); if (!r.over) note(); };
  audio.ontimeupdate = update; audio.onended = finish;
  if ('mediaSession' in navigator) for (const [n, f] of [['play', resume], ['pause', () => audio.pause()], ['previoustrack', back], ['nexttrack', next], ['seekto', (d) => { audio.currentTime = d.seekTime; update(); }]]) try { navigator.mediaSession.setActionHandler(n, f); } catch { /* not supported */ }
  audio.src = url; update(); audio.play().catch((e) => { if (blocked(e) && run === r) askTap(() => audio.play().catch(() => {})); });
}
document.addEventListener('visibilitychange', () => { if (document.hidden && run && !run.over) run.note(); });
addEventListener('pagehide', () => { if (run && !run.over) run.note(); });
window.__all = () => ({ run, audio });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch((e) => console.warn('offline', e));
if (new URLSearchParams(location.search).has('go')) prepare(); else settings();
