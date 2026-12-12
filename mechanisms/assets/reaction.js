/* One reaction page: video + synced steps, predict-pauses, 3D path, quiz that feeds the review deck. */
{
const D = JSON.parse(document.getElementById('data').textContent);
const $ = id => document.getElementById(id);
const {el, shuffle, toast, tile, dots, LV} = App;
const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
$('title').textContent = D.title; $('subtitle').textContent = D.subtitle; $('equation').textContent = D.equation;
$('series').textContent = D.series;
$('tile').replaceWith(tile(D, 'lg'));
document.querySelectorAll('.rtitle').forEach(s => { s.textContent = D.title; });
if (!D.equation) $('equation').hidden = true;

// ---- video + steps
const vid = $('vid');
const chap = (D.chapters || []).filter(c => c.stage);
const items = chap.map((c, i) => {
  const li = el('li'), b = el('button'); b.type = 'button';
  b.append(el('span', 'n', String(i + 1)), el('span', null, c.name), el('span', 't', fmt(c.t)));
  b.addEventListener('click', () => { vid.currentTime = c.t + 0.05; pausedAt = i; vid.play().catch(() => {}); });
  li.append(b); $('steps').append(li); return b;
});
if (!chap.length) D.steps.forEach((s, i) => { const li = el('li'), b = el('button'); b.type = 'button'; b.append(el('span', 'n', String(i + 1)), el('span', null, s)); li.append(b); $('steps').append(li); });
const show = i => {
  items.forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('done', j < i); });
  const c = chap[i], st = c && D.stages[c.stage - 1];
  $('nowH').textContent = st ? st.heading : (D.hook || 'Press play');
  $('nowT').textContent = st ? st.text : D.subtitle;
};
const cur = () => { let i = -1; chap.forEach((c, j) => { if (vid.currentTime >= c.t) i = j; }); return i; };
let last = -2, pausedAt = -1;
const predict = $('pauseStep');
predict.addEventListener('click', () => predict.setAttribute('aria-pressed', predict.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'));
vid.addEventListener('timeupdate', () => {
  const i = cur(); if (i !== last) { last = i; show(i); }
  if (predict.getAttribute('aria-pressed') === 'true' && !vid.paused && i >= 0 && i + 1 < chap.length && pausedAt !== i
      && vid.currentTime >= chap[i + 1].t - 0.35) {
    pausedAt = i; vid.pause();
    $('nowH').textContent = 'Your turn: predict the next arrow';
    $('nowT').textContent = `Next: “${chap[i + 1].name}”. Where do the electrons go? Sketch it, then press play.`;
  }
});
vid.addEventListener('seeked', () => { if (cur() < pausedAt) pausedAt = cur() - 1; });
const speeds = [1, 0.75, 0.5, 1.5];
$('speed').addEventListener('click', () => {
  const s = speeds[(speeds.indexOf(vid.playbackRate) + 1) % speeds.length] || 1;
  vid.playbackRate = s; $('speed').textContent = `Speed ${s}×`;
});
show(-1);

// ---- 3D path (3Dmol.js loaded only when the section comes into view)
const P = D.paths && D.paths[0];
if (P) {
  $('model').hidden = false;
  $('mH').textContent = 'The key step in 3D: ' + (P.heading || '');
  $('mT').textContent = 'Drag to rotate, scroll to zoom. The slider moves along the computed path. Dashed lines are partial bonds: blue forming, red breaking.';
  const n = P.frames.length, slide = $('slide'); slide.max = String(Math.max(0, n - 1));
  let viewer = null, frame = 0;
  const dist = (F, b) => Math.hypot(...[0, 1, 2].map(k => F[b.a][k] - F[b.b][k]));
  const series = (P.bonds || []).map(b => ({b, v: P.frames.map(F => dist(F, b))}));
  const drawE = () => {
    const s = $('es'), W = s.clientWidth, H = s.clientHeight; if (!W || !n || !series.length) return;
    const pad = {l: W < 420 ? 30 : 44, r: 12, t: 14, b: 28};
    const all = series.flatMap(x => x.v), lo = Math.min(...all) - 0.1, hi = Math.max(...all) + 0.1;
    const x = i => pad.l + (W - pad.l - pad.r) * i / (n - 1), y = v => pad.t + (H - pad.t - pad.b) * (hi - v) / (hi - lo);
    const ts = P.ts != null ? P.ts : 0;
    let g = `<line x1="${x(ts)}" y1="${pad.t}" x2="${x(ts)}" y2="${H - pad.b}" stroke="var(--line)" stroke-dasharray="4 4"/>
      <text x="${x(ts)}" y="${pad.t + 2}" text-anchor="middle" font-size="15" fill="var(--acc)">‡</text>`;
    [1.5, 2, 2.5, 3].filter(v => v > lo && v < hi).forEach(v => { g += `<text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--muted)">${v.toFixed(1)} Å</text>`; });
    series.forEach(({b, v}) => {
      const col = b.kind === 'forming' ? 'var(--nu)' : 'var(--el)';
      g += `<polyline points="${v.map((d, i) => `${x(i).toFixed(1)},${y(d).toFixed(1)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>`;
      const li = b.kind === 'forming' ? 0 : n - 1;
      g += `<text x="${x(li) + (li ? -4 : 4)}" y="${y(v[li]) - 8}" font-size="13" fill="${col}" text-anchor="${li ? 'end' : 'start'}">${b.label} ${b.kind}</text>`;
      g += `<circle cx="${x(frame)}" cy="${y(v[frame])}" r="6" fill="${col}" stroke="var(--card)" stroke-width="2"/>`;
    });
    g += `<text x="${pad.l}" y="${H - 8}" font-size="13" fill="var(--muted)">start</text><text x="${W - pad.r}" y="${H - 8}" font-size="13" fill="var(--muted)" text-anchor="end">product</text>`;
    s.innerHTML = g;
  };
  new ResizeObserver(drawE).observe($('es'));
  const lbl = (P.bonds || []).map(b => b.label).join(' and ');
  $('eN').textContent = `Geometry: ${P.method}; the reacting atoms are driven along the path, everything else relaxes. ${lbl ? lbl + ' change together in one step. ' : ''}‡ marks where both bonds are equally stretched; energies at this level are too rough to quote.`;
  const go = i => {
    frame = Math.max(0, Math.min(n - 1, i)); slide.value = String(frame); drawE();
    const F = P.frames[frame];
    if (F && P.bonds && P.bonds.length) {
      let txt = P.bonds.map(b => `${b.label} ${dist(F, b).toFixed(2)} Å`).join(' · ');
      if (P.bonds.length === 2 && P.bonds[0].a === P.bonds[1].a) {
        const c = F[P.bonds[0].a], u = [0, 1, 2].map(k => F[P.bonds[0].b][k] - c[k]), v = [0, 1, 2].map(k => F[P.bonds[1].b][k] - c[k]);
        txt += ` · angle ${(Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI).toFixed(0)}°`;
      }
      $('dR').textContent = txt;
    }
    if (!viewer) return;
    const r = viewer.setFrame(frame);
    (r && r.then ? r : Promise.resolve()).then(() => {
      viewer.removeAllShapes();
      (P.bonds || []).forEach(b => {
        const d = dist(F, b), full = dist(b.kind === 'forming' ? P.frames[n - 1] : P.frames[0], b);
        if (d > full * 1.08 && d < full * 1.45) {
          const pt = i => ({x: F[i][0], y: F[i][1], z: F[i][2]});
          viewer.addCylinder({start: pt(b.a), end: pt(b.b), radius: 0.09, dashed: true, dashLength: 0.18, gapLength: 0.14,
                              color: b.kind === 'forming' ? '#286ee6' : '#e1323c', fromCap: 1, toCap: 1});
        }
      });
      viewer.render();
    });
  };
  let timer = null;
  const stop = () => { if (timer) { clearInterval(timer); timer = null; $('play').textContent = 'Play'; } };
  slide.addEventListener('input', () => { stop(); go(+slide.value); });
  $('play').addEventListener('click', () => {
    if (timer) return stop();
    if (frame >= n - 1) go(0);
    $('play').textContent = 'Pause';
    timer = setInterval(() => { if (frame >= n - 1) return stop(); go(frame + 1); }, 220);
  });
  const init3D = () => {
    viewer = $3Dmol.createViewer($('mol'), {backgroundAlpha: 0});
    viewer.setBackgroundColor(0xffffff, 0);
    viewer.addModelsAsFrames(P.xyz, 'xyz');
    viewer.setStyle({}, {stick: {radius: 0.13, colorscheme: 'Jmol'}, sphere: {scale: 0.24, colorscheme: 'Jmol'}});
    viewer.zoomTo(); viewer.zoom(1.15); go(frame);
  };
  go(0);
  const load3D = () => {
    if (window.$3Dmol) return init3D();
    const sc = document.createElement('script'); sc.src = '../assets/3Dmol-min.js'; sc.onload = init3D;
    sc.onerror = () => $('mol').append(el('p', 'note', 'The 3D viewer could not load.'));
    document.body.append(sc);
  };
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); load3D(); } }, {rootMargin: '300px'});
  io.observe($('mol'));
}

// ---- quiz -> review deck
if (D.quiz && D.quiz.length) {
  $('quizS').hidden = false;
  let right = 0, answered = 0;
  const sc = () => { $('score').textContent = answered ? `${right} of ${answered} right.` : ''; };
  D.quiz.forEach((q, qi) => {
    const c = el('div', 'card q'); c.append(el('h3', null, q.q));
    const why = el('p', 'why'); why.hidden = true;
    const sched = el('p', 'sched'); sched.hidden = true;
    const order = shuffle(q.options.map((o, i) => i));
    const bs = order.map((i, pos) => {
      const b = el('button', 'opt'); b.type = 'button';
      b.append(el('span', 'k', String.fromCharCode(65 + pos)), el('span', null, q.options[i]));
      b.addEventListener('click', () => {
        if (c.dataset.done) return; c.dataset.done = '1'; answered++;
        const ok = i === q.answer; if (ok) right++;
        bs.forEach((x, p) => { const j = order[p]; if (j === q.answer) x.classList.add('right'); else if (j === i) x.classList.add('wrong'); else x.classList.add('dim'); });
        why.replaceChildren(el('b', null, ok ? 'Right. ' : 'Not quite. '), q.why || ''); why.hidden = false; sc();
        if (!ok) c.classList.add('shake');
        const had = SRS.card(q.id);
        const card = SRS.grade(q.id, ok ? (had ? 3 : 2) : 1);
        
      });
      c.append(b); return b;
    });
    c.append(why, sched); $('quiz').append(c);
  });
  $('train').href = '../review.html?r=' + encodeURIComponent(D.slug);
  const foot = () => App.data().then(X => {
    const ids = X.cards.filter(k => k.slug === D.slug).map(k => k.id), seen = SRS.seen(ids).length, lv = SRS.groupLevel(ids);
    $('lvl').replaceChildren(); if (seen) $('lvl').append(dots(lv, D.group, D.slug));
    $('trainN').textContent = `${ids.length} questions`;
  }).catch(() => {});
  foot(); addEventListener('srs-change', foot);
} else {
  $('quizS').hidden = true; $('pretest').hidden = true;
}

// ---- "draw it yourself" in Arrow Lab (site_config.json "arrowlab": which reactions it has)
{
  const AL = (window.ABA_DATA && ABA_DATA.site && ABA_DATA.site.arrowlab) || null, m = AL && AL.map && AL.map[D.slug];
  if (m) { $('labA').href = AL.url + 'play.html?m=' + encodeURIComponent(m); $('labS').hidden = false; }
}

// ---- variations and scope
if ((D.variations || []).length) {
  $('varS').hidden = false;
  D.variations.forEach(v => {
    const c = el('div', 'card var'); c.append(el('h3', null, v.name));
    const rx = el('p', 'rx'); rx.append(v.reagents + '  '); rx.append(el('span', null, '→ ' + v.product)); c.append(rx);
    if (v.note) c.append(el('p', null, v.note));
    const src = el('p', 'src');
    if (v.doi) { const a = el('a', null, v.ref); a.href = 'https://doi.org/' + v.doi; a.rel = 'noopener'; src.append(a); } else src.append(v.ref || '');
    c.append(src); $('vars').append(c);
  });
}
if ((D.scope || []).length) {
  $('varS').hidden = false; $('scopeW').hidden = false;
  const head = ['Substrate', 'Pathway', 'Stereochemistry'];
  D.scope.forEach(r => { const tr = el('tr'); r.forEach((x, i) => { const td = el('td', null, x); td.dataset.l = head[i]; tr.append(td); }); $('scope').tBodies[0].append(tr); });
}

// ---- mistake, key points, papers, prev/next
if (D.mistake && (D.mistake.wrong || D.mistake.right)) {
  $('mkC').hidden = false;
  [['✗', 'var(--el)', D.mistake.wrong], ['✓', 'var(--ok)', D.mistake.right]].forEach(([s, col, t]) => {
    if (!t) return; const p = el('p'), b = el('b', null, s); b.style.background = col; p.append(b, el('span', null, t)); $('mk').append(p);
  });
}
(D.takeaways || []).forEach(t => $('keys').append(el('li', null, t)));
const ref = $('ref');
if (!(D.paths || []).length) $('note3d').hidden = true;
const doiLink = r => {
  const frag = document.createDocumentFragment(), mm = /(?:doi:\s*)?(10\.\d{4,9}\/\S+)/.exec(r);
  if (!mm) { frag.append(r); return frag; }
  const doi = mm[1].replace(/[.,;)]$/, ''), i = r.indexOf(mm[0]);
  const a = el('a', null, 'doi:' + doi); a.href = 'https://doi.org/' + doi; a.rel = 'noopener';
  frag.append(r.slice(0, i), a, r.slice(i + mm[0].length)); return frag;
};
if ((D.references || []).length) {
  ref.append(el('b', null, 'Original papers'));
  const ol = el('ol'); ol.style.margin = '6px 0 0'; ol.style.paddingLeft = '20px';
  D.references.forEach(r => { const li = el('li'); li.append(doiLink(r)); ol.append(li); });
  ref.after(ol);
} else if (D.reference) { ref.append('First report: '); ref.append(doiLink(D.reference)); }
[['prev', '← Previous'], ['next', 'Next →']].forEach(([k, lab]) => {
  const x = D[k]; if (!x) { $('pn').append(el('span')); return; }
  const a = el('a', k === 'next' ? 'r' : null); a.href = `../${x.slug}/index.html`;
  const meta = (window.ABA_DATA && ABA_DATA.reactions.find(r => r.slug === x.slug)) || null;
  const txt = el('span'); txt.append(el('small', null, lab), x.title);
  if (meta && k === 'prev') a.append(tile(meta, 'sm'), txt); else if (meta) a.append(txt, tile(meta, 'sm')); else a.append(txt);
  $('pn').append(a);
});
}
