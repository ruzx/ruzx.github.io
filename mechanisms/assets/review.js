/* Practice page: interleaved retrieval practice with FSRS spacing and successive relearning. */
{
const $ = id => document.getElementById(id);
const {el, shuffle, toast, tile, dots, LV} = App;
const params = new URLSearchParams(location.search);
const GOAL = 10;
let D, rx = {}, idsOf = {};

// interleave: spread cards so the same reaction does not come twice in a row when avoidable
function interleave(cards) {
  const groups = {}; shuffle(cards).forEach(c => (groups[c.slug] = groups[c.slug] || []).push(c));
  const out = []; let last = null;
  while (out.length < cards.length) {
    const keys = Object.keys(groups).filter(k => groups[k].length).sort((a, b) => groups[b].length - groups[a].length);
    const k = keys.find(x => x !== last) || keys[0];
    out.push(groups[k].shift()); last = k;
  }
  return out;
}

function pick(mode) {
  const now = Date.now(), all = D.cards;
  if (mode === 'due') return interleave(all.filter(c => { const k = SRS.card(c.id); return k && k.due <= now; }).slice(0, 60));
  if (mode === 'new') {
    const rank = {quiz: 0, mistake: 1, order: 2, name: 3};
    return interleave(all.filter(c => !SRS.card(c.id)).sort((a, b) => rank[a.kind] - rank[b.kind]).slice(0, 40)).slice(0, 10);
  }
  if (mode === 'weak') return interleave(all.filter(c => { const k = SRS.card(c.id); return k && (k.state === 'learn' || k.lapses || SRS.R(k) < 0.85); })).slice(0, 20);
  if (mode === 'mix') return interleave(shuffle(all).slice(0, 10));
  if (mode.startsWith('r:')) {
    const s = mode.slice(2), mine = all.filter(c => c.slug === s);
    const due = mine.filter(c => { const k = SRS.card(c.id); return !k || k.due <= now; });
    return shuffle(due.length ? due : mine);
  }
  return [];
}

// ---------- session
let queue = [], pos = 0, firstOk = 0, firstSeen = new Set(), retry = {}, cur = null, phase = 'ask', prev = null, before = {};
function start(mode, label) {
  queue = pick(mode); pos = 0; firstOk = 0; firstSeen = new Set(); retry = {};
  if (!queue.length) { toast(mode === 'due' ? 'Nothing is due right now.' : 'No cards for that yet.'); return showMenu(); }
  before = {}; D.reactions.forEach(r => { before[r.slug] = SRS.groupLevel(idsOf[r.slug]); });
  $('menu').hidden = true; $('sess').hidden = false; scrollTo(0, 0);
  history.replaceState(null, '', location.pathname + (label ? '?' + label : ''));
  next();
}
function showMenu() { $('menu').hidden = false; $('sess').hidden = true; history.replaceState(null, '', location.pathname); menu(); }
function next() {
  if (pos >= queue.length) return finish();
  cur = queue[pos]; phase = 'ask';
  $('cnt').textContent = `${pos + 1} / ${queue.length}`;
  $('bar').style.width = (100 * pos / queue.length) + '%';
  const f = $('flash'); f.replaceChildren(); f.classList.remove('pop'); void f.offsetWidth; f.classList.add('pop');
  const r = rx[cur.slug];
  const tag = el('a', 'tag'); tag.href = `${cur.slug}/index.html`;
  tag.append(tile(r, 'sm'), r.title, el('span', 'kind', {quiz: 'question', mistake: 'spot the mistake', order: 'step order', name: 'which reaction?'}[cur.kind]));
  f.append(tag, el('h2', null, cur.q));
  if (cur.eq) f.append(el('div', 'eqbig', cur.eq));
  const order = shuffle(cur.options.map((o, i) => i)), opts = el('div');
  const bs = order.map((i, p) => {
    const b = el('button', 'opt'); b.type = 'button';
    b.append(el('span', 'k', String(p + 1)), el('span', null, cur.options[i]));
    b.addEventListener('click', () => answer(i, bs, order));
    opts.append(b); return b;
  });
  f.append(opts);
  prev = SRS.preview(cur.id);
}
function answer(i, bs, order) {
  if (phase !== 'ask') return; phase = 'rate';
  const ok = i === cur.answer, f = $('flash'), first = !firstSeen.has(cur.id);
  firstSeen.add(cur.id); if (ok && first) firstOk++;
  bs.forEach((b, p) => { const j = order[p]; b.classList.add(j === cur.answer ? 'right' : j === i ? 'wrong' : 'dim'); });
  const why = el('p', 'why'); why.append(el('b', null, ok ? 'Right. ' : 'Not quite. '), cur.why || ''); f.append(why);
  if (!ok) {
    f.classList.add('shake');
    SRS.grade(cur.id, 1);
    if ((retry[cur.id] || 0) < 3) { retry[cur.id] = (retry[cur.id] || 0) + 1; queue.splice(Math.min(queue.length, pos + 3), 0, cur); }
    const row = el('p', 'note'); row.append('It comes back in a few cards. ');
    const w = el('a', 'textlink', 'Rewatch the mechanism'); w.href = `${cur.slug}/index.html`; row.append(w);
    const go = el('button', 'btn sm', 'Continue'); go.type = 'button'; go.style.marginTop = '12px'; go.onclick = () => { pos++; next(); };
    f.append(row, go); go.focus({preventScroll: true});
  } else {
    const rate = el('div', 'rate');
    [[2, 'Hard'], [3, 'Good'], [4, 'Easy']].forEach(([g, name]) => {
      const b = el('button', g === 3 ? 'good' : null); b.type = 'button';
      b.append(name, el('small', null, prev[g])); b.onclick = () => rateIt(g); rate.append(b);
    });
    f.append(el('p', 'note', 'How easily did it come to mind? (sets when you see it again)'), rate);
    rate.children[1].focus({preventScroll: true});
  }
}
function rateIt(g) { if (phase !== 'rate') return; phase = 'x'; SRS.grade(cur.id, g); pos++; next(); }
function finish() {
  $('bar').style.width = '100%';
  const f = $('flash'); f.replaceChildren();
  const n = firstSeen.size, box = el('div', 'done-card');
  box.append(el('h2', null, `${firstOk} of ${n} right first time`));
  const missed = n - firstOk;
  box.append(el('p', 'sub', missed === 1 ? 'The one you missed was practised again until correct; it comes back soon.' : missed ? `The ${missed} you missed were practised again until correct; they come back soon.` : 'Clean run. These cards now wait longer before they come back.'));
  const ups = el('div', 'ups');
  D.reactions.forEach(r => {
    const now = SRS.groupLevel(idsOf[r.slug]);
    if (now > before[r.slug]) { const d = el('div'); d.append(tile(r, 'sm'), r.title, dots(now, r.group), el('span', 'note', LV[now])); ups.append(d); }
  });
  if (ups.children.length) box.append(el('p', 'note', 'Recall level went up:'), ups);
  const row = el('div'); row.style.marginTop = '20px';
  const back = el('button', 'btn sm', 'Done'); back.type = 'button'; back.onclick = showMenu;
  row.append(back); box.append(row); f.append(box); back.focus();
}
$('quit').addEventListener('click', showMenu);
addEventListener('keydown', e => {
  if ($('sess').hidden || e.target.closest('input,textarea')) return;
  const f = $('flash');
  if (phase === 'ask' && /^[1-4]$/.test(e.key)) { const b = f.querySelectorAll('.opt')[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } }
  else if (phase === 'rate') {
    const m = {h: 2, ' ': 3, Enter: 3, g: 3, e: 4}[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (f.querySelector('.rate') && m) { e.preventDefault(); rateIt(m); }
    else if (!f.querySelector('.rate') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); f.querySelector('.btn').click(); }
  }
});

// ---------- menu
function menu() {
  const ids = D.cards.map(c => c.id), s = SRS.stats(ids), weak = pick('weak').length;
  $('mDue').textContent = s.due; $('mNew').textContent = Math.min(10, s.total - s.seen); $('mWeak').textContent = weak;
  document.querySelector('[data-mode=due]').setAttribute('aria-disabled', String(!s.due));
  document.querySelector('[data-mode=new]').setAttribute('aria-disabled', String(s.total === s.seen));
  document.querySelector('[data-mode=weak]').setAttribute('aria-disabled', String(!weak));
  $('menuSub').textContent = s.due ? `${s.due} card${s.due > 1 ? 's' : ''} due, about ${Math.max(1, Math.round(s.due * 12 / 60))} min.`
    : s.seen ? `Nothing due. ${s.seen} of ${s.total} cards started.` : 'Short, regular sessions of recall work better than long ones before an exam.';
  const t = SRS.todayCount(); $('goalN').textContent = `${t} / ${GOAL}`; $('goalBar').style.width = Math.min(100, 100 * t / GOAL) + '%';
  const b = $('bench'); b.replaceChildren();
  D.reactions.forEach(r => {
    const mine = idsOf[r.slug], seen = SRS.seen(mine).length, lv = SRS.groupLevel(mine);
    const row = el('div', 'brow'), a = el('a', null, r.title); a.href = `${r.slug}/index.html`;
    const mid = el('div'); mid.append(a, el('br'), el('span', 'note', seen ? `${seen} of ${mine.length} cards started` : `${mine.length} cards`));
    mid.lastChild.style.margin = 0;
    const go = el('button', 'chip', 'Practise'); go.type = 'button'; go.onclick = () => start('r:' + r.slug, 'r=' + r.slug);
    row.append(tile(r, 'sm'), mid, dots(lv, r.group), go); b.append(row);
  });
}
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => start(b.dataset.mode, 'start=' + b.dataset.mode)));
$('exp').addEventListener('click', () => {
  const a = el('a'); a.href = URL.createObjectURL(new Blob([SRS.export()], {type: 'application/json'}));
  a.download = `mechanisms-progress-${SRS.dayKey(Date.now())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
$('imp').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { SRS.import(await f.text()); toast('Progress loaded.'); menu(); } catch (err) { toast('That file is not a progress file.'); }
});
$('rst').addEventListener('click', () => {
  const b = $('rst');
  if (b.dataset.sure) { SRS.reset(); menu(); toast('Progress reset.'); b.textContent = 'Reset'; delete b.dataset.sure; }
  else { b.dataset.sure = '1'; b.textContent = 'Click again to erase all progress'; setTimeout(() => { b.textContent = 'Reset'; delete b.dataset.sure; }, 4000); }
});

App.data().then(x => {
  D = x; D.reactions.forEach(r => { rx[r.slug] = r; idsOf[r.slug] = []; }); D.cards.forEach(c => idsOf[c.slug] && idsOf[c.slug].push(c.id));
  const r = params.get('r'), s = params.get('start');
  if (r && rx[r]) start('r:' + r, 'r=' + r); else if (s) start(s, 'start=' + s); else menu();
}).catch(() => toast('Could not load the cards.'));
}
