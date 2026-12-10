/* Library page: reactions as periodic-table tiles, a small practice line, save-all-offline. */
{
const $ = id => document.getElementById(id);
const {el, toast, tile, dots} = App;
let D, filter = 'all';

function strip() {
  const ids = D.cards.map(c => c.id), s = SRS.stats(ids), box = $('strip');
  box.replaceChildren(); box.hidden = false;
  const a = el('a', 'textlink'); a.href = 'review.html';
  if (s.due) { box.append(el('span', null, `Practice: ${s.due} card${s.due > 1 ? 's' : ''} due`)); a.href = 'review.html?start=due'; a.textContent = 'Practise now'; }
  else if (s.seen) { box.append(el('span', null, 'Practice: nothing due')); a.textContent = 'Open practice'; }
  else { box.append(el('span', null, 'Answer the questions under any video and they come back later for spaced practice.')); a.textContent = 'How it works'; }
  box.append(a);
  if (s.seen) { const t = el('span', 'note tnum', `today ${SRS.todayCount()} / 10`); t.style.margin = 0; box.append(el('span', 'sep'), t); }
}

function render() {
  const q = $('q').value.trim().toLowerCase();
  const groups = new Map();
  D.reactions.forEach(r => {
    if (filter !== 'all' && r.kind !== filter) return;
    if (q && ![r.title, r.subtitle, r.hook, r.series, r.equation, r.symbol].join(' ').toLowerCase().includes(q)) return;
    if (!groups.has(r.series)) groups.set(r.series, []);
    groups.get(r.series).push(r);
  });
  const box = $('groups'); box.replaceChildren();
  groups.forEach((list, name) => {
    const g = el('section', `group g${list[0].group % 6}`), h = el('h2'); h.append(el('i'), name); g.append(h);
    const grid = el('div', 'grid');
    list.forEach(r => {
      const ids = D.cards.filter(c => c.slug === r.slug).map(c => c.id);
      const a = el('a', `rc g${r.group % 6}`); a.href = `${r.slug}/index.html`;
      const ph = el('div', 'ph'), img = el('img'); img.src = `${r.slug}/poster.jpg`; img.alt = ''; img.loading = 'lazy'; ph.append(img);
      if (r.duration) ph.append(el('span', 'pill', `▶ ${Math.round(r.duration)} s`));
      const c = el('div', 'c'), t = el('div', 't');
      t.append(el('h3', null, r.title), el('p', 's', r.subtitle));
      const meta = el('div', 'meta');
      meta.append(el('span', null, `${r.steps} step${r.steps === 1 ? '' : 's'}`));
      if (r.has3d) meta.append(el('span', null, '3D model'));
      if (SRS.seen(ids).length) meta.append(dots(SRS.groupLevel(ids), r.group));
      t.append(meta); c.append(tile(r), t); a.append(ph, c); grid.append(a);
    });
    g.append(grid); box.append(g);
  });
  $('empty').hidden = groups.size > 0;
}

document.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => {
  filter = b.dataset.f; document.querySelectorAll('[data-f]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); render();
}));
$('q').addEventListener('input', render);

// save every video for offline use (the service worker serves them from this cache)
async function offlineState() {
  if (!('caches' in window) || location.protocol === 'file:') { $('saveAll').hidden = true; return; }
  const c = await caches.open('aba-media'); let n = 0;
  for (const r of D.reactions) if (await c.match(new URL(`${r.slug}/video.mp4`, location.href).href)) n++;
  $('saveN').textContent = n ? `(${n} of ${D.reactions.length} saved)` : '';
}
$('saveAll').addEventListener('click', async () => {
  const mb = D.reactions.reduce((s, r) => s + (r.mb || 0), 0);
  const c = await caches.open('aba-media'); let i = 0;
  for (const r of D.reactions) {
    i++; $('saveN').textContent = `saving ${i} / ${D.reactions.length} (${mb.toFixed(0)} MB in all)…`;
    const url = new URL(`${r.slug}/video.mp4`, location.href).href;
    if (await c.match(url)) continue;
    try { const res = await fetch(url, {cache: 'no-cache'}); if (res.ok && res.status === 200) await c.put(url, res); }
    catch (e) { toast('Could not download all videos. Check the connection and try again.'); break; }
  }
  offlineState(); toast('Videos saved for offline use.');
});

App.data().then(x => { D = x; strip(); render(); offlineState(); }).catch(() => { $('groups').append(el('p', 'empty', 'Could not load the reaction list.')); });
addEventListener('srs-change', () => D && (strip(), render()));
}
