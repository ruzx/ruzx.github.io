/* OrgChem Instruments Explorer — shared helpers: nav, theme, canvas, spectrum simulators */
(function () {
  const OCE = (window.OCE = {});

  /* ---------- theme: 'hex' (modern, default) | 'light' | 'dark' ---------- */
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  OCE.theme = function (t) {
    if (t === undefined) return document.body.classList.contains('hex') ? 'hex' : document.body.classList.contains('dark') ? 'dark' : 'light';
    document.body.classList.toggle('dark', t !== 'light'); document.body.classList.toggle('hex', t === 'hex');
    store('oce-theme2', t); window.dispatchEvent(new Event('oce-redraw'));
    document.querySelectorAll('.themes button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  };
  OCE.initTheme = function () { const t = store('oce-theme2') || 'hex'; document.body.classList.toggle('dark', t !== 'light'); document.body.classList.toggle('hex', t === 'hex'); };
  OCE.toggleTheme = function () { const order = ['hex', 'light', 'dark']; OCE.theme(order[(order.indexOf(OCE.theme()) + 1) % 3]); };

  /* ---------- top bar ---------- */
  const PAGES = [
    ['index.html', 'Home', ''],
    { label: 'Spectroscopy', items: [['nmr.html', 'NMR (¹H, ¹³C, DEPT)', 'nmr'], ['ssnmr.html', 'Solid-state NMR (MAS)', 'ssnmr'], ['ir.html', 'Infrared', 'ir'], ['epr.html', 'EPR / ESR', 'epr']] },
    { label: 'Analysis', items: [['ms.html', 'Mass spectrometry', 'ms'], ['chromatography.html', 'HPLC · GC · GC-MS · LC-MS', 'chrom'], ['electrochem.html', 'Electrochemistry & CV', 'ec']] },
    { label: '3D lab', items: [['simulator.html', 'Simulator: HPLC and LC/Q-TOF', 'sim'], ['virtual-lab.html', 'Virtual lab: use the instruments', 'vlab'], ['instruments.html', 'Look inside the instruments', '3d']] },
    ['synthesis.html', 'Synthesis', 'syn'],
    ['map.html', 'Map', 'map'],
    { label: 'Practice', items: [['unknowns.html', 'Unknowns', 'unk'], ['handouts.html', 'Handouts', 'ho']] }
  ];
  OCE.nav = function (active) {
    OCE.initTheme();
    const bar = document.createElement('header');
    bar.className = 'topbar';
    const html = PAGES.map(p => {
      if (Array.isArray(p)) return `<a href="${p[0]}" class="${p[2] === active ? 'on' : ''}">${p[1]}</a>`;
      const on = p.items.some(i => i[2] === active);
      return `<div class="dd"><a href="${p.items[0][0]}" class="${on ? 'on' : ''} has-menu" tabindex="0">${p.label}</a><div class="menu">${p.items.map(i => `<a href="${i[0]}" class="${i[2] === active ? 'cur' : ''}">${i[1]}</a>`).join('')}</div></div>`;
    }).join('');
    bar.innerHTML = `<div class="in">
      <a class="brand" href="index.html"><span class="logo">⌬</span><span>OrgChem Instruments <small>Explorer</small></span></a>
      <nav class="nav">${html}</nav>
      <div class="themes" title="Theme"><button data-t="hex" title="Modern (default)"><i style="background:linear-gradient(135deg,#0b1120 50%,#8b8cff 50%)"></i></button><button data-t="light" title="Light"><i style="background:#f6f5f1"></i></button><button data-t="dark" title="Dark"><i style="background:#1d212b"></i></button></div></div>`;
    document.body.prepend(bar);
    bar.querySelectorAll('.themes button').forEach(b => { b.onclick = () => OCE.theme(b.dataset.t); b.classList.toggle('on', b.dataset.t === OCE.theme()); });
    const tip = document.createElement('div'); tip.className = 'tip'; tip.id = 'tip'; document.body.appendChild(tip);
  };
  OCE.tip = function (html, x, y) {
    const t = document.getElementById('tip'); if (!t) return;
    if (!html) { t.style.opacity = 0; return; }
    t.innerHTML = html; t.style.opacity = 1;
    const w = t.offsetWidth, h = t.offsetHeight;
    t.style.left = Math.min(window.innerWidth - w - 10, x + 14) + 'px';
    t.style.top = Math.max(10, y - h - 12) + 'px';
  };

  OCE.css = n => getComputedStyle(document.body).getPropertyValue(n).trim();
  OCE.canvas = function (cv) {
    const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, W: r.width, H: r.height };
  };
  OCE.byId = id => window.MOLECULES.find(m => m.id === id);
  OCE.alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  OCE.niceStep = function (span, target) {
    const raw = span / target, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
  };

  /* ---------- NMR simulation ---------- */
  function binom(k) { let row = [1]; for (let i = 0; i < k; i++) { const nx = [1]; for (let j = 1; j < row.length; j++) nx.push(row[j - 1] + row[j]); nx.push(1); row = nx; } return row; }
  OCE.binom = binom;
  function seeded(s) { return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  /* lines of one multiplet, offsets in Hz relative to centre, intensities sum to 1 */
  OCE.multipletHz = function (sig) {
    if (sig.mult === 'm' && sig.range) {
      const rnd = seeded(Math.round(sig.d * 1000));
      const lines = []; const N = 14;
      for (let i = 0; i < N; i++) lines.push({ hz: null, f: i / (N - 1), a: 0.4 + rnd() });
      return { ppmLines: lines.map(l => ({ ppm: sig.range[0] + l.f * (sig.range[1] - sig.range[0]), a: l.a })), lines: null };
    }
    let lines = [{ hz: 0, a: 1 }];
    (sig.J || []).forEach(({ J, k }) => {
      const b = binom(k), tot = b.reduce((s, v) => s + v, 0), nx = [];
      lines.forEach(l => b.forEach((c, i) => nx.push({ hz: l.hz + (i - k / 2) * J, a: l.a * c / tot })));
      // merge coincident lines
      const m = {}; nx.forEach(l => { const key = l.hz.toFixed(3); m[key] = (m[key] || 0) + l.a; });
      lines = Object.keys(m).map(k2 => ({ hz: +k2, a: m[k2] }));
    });
    return { lines: lines.sort((a, b) => a.hz - b.hz) };
  };
  /* all lines {ppm, area, g, sigIdx, w(ppm half-width)} for a 1H spectrum */
  OCE.h1Lines = function (mol, MHz, lwHz) {
    const out = [];
    mol.h1.forEach((s, si) => {
      const w = ((s.broad ? 22 : 0) + lwHz) / 2 / MHz;
      const mp = OCE.multipletHz(s);
      if (mp.ppmLines) {
        const tot = mp.ppmLines.reduce((a, l) => a + l.a, 0);
        const wm = Math.max(w, 1.6 / MHz);
        mp.ppmLines.forEach(l => out.push({ ppm: l.ppm, area: s.n * l.a / tot, g: s.g, si, w: wm }));
      } else mp.lines.forEach(l => out.push({ ppm: s.d + l.hz / MHz, area: s.n * l.a, g: s.g, si, w }));
    });
    return out;
  };
  OCE.solventLines = function (nuc, MHz, lwHz) {
    if (nuc === '1H') return [{ ppm: 7.26, area: 0.12, g: '_solv', si: -1, w: lwHz / 2 / MHz, solv: 'CHCl₃ (residual in CDCl₃)' },
      { ppm: 0.0, area: 0.5, g: '_solv', si: -2, w: lwHz / 2 / MHz, solv: 'TMS reference (0.00 ppm)' }];
    const J = 32 / (MHz / 4);  // 13C-2H coupling ~32 Hz, 13C freq = MHz/4
    return [-1, 0, 1].map(i => ({ ppm: 77.16 + i * J, area: 0.7, g: '_solv', si: -1, w: 0.03, solv: 'CDCl₃ triplet (77.16 ppm, 1:1:1 from ²H, I = 1)' }));
  };
  OCE.lor = (x, x0, w) => w * w / ((x - x0) * (x - x0) + w * w);

  /* evaluate a sum of Lorentzians on a grid merged with line centres (so narrow tops are never missed) */
  OCE.evalLines = function (lines, hi, lo, n) {
    const xs = [];
    for (let i = 0; i <= n; i++) xs.push(hi - (hi - lo) * i / n);
    lines.forEach(l => { if (l.ppm <= hi && l.ppm >= lo) xs.push(l.ppm); });
    xs.sort((a, b) => b - a);
    return xs;
  };

  /* draw an NMR-style spectrum. lines: [{ppm, area, w, g, si}] ; returns geometry for hit tests */
  OCE.drawNMR = function (cv, o) {
    const { ctx, W, H } = OCE.canvas(cv);
    const ink = OCE.css('--ink'), ink3 = OCE.css('--ink3'), line = OCE.css('--line'), acc = OCE.css('--accent');
    const padL = o.padL ?? 18, padR = o.padR ?? 18, padT = o.padT ?? 26, padB = o.padB ?? 38;
    const [hi, lo] = o.range;
    const X = p => padL + (hi - p) / (hi - lo) * (W - padL - padR);
    const P = x => hi - (x - padL) / (W - padL - padR) * (hi - lo);
    const base = H - padB;
    ctx.clearRect(0, 0, W, H);

    // region bands
    if (o.bands) o.bands.forEach(b => {
      const x1 = X(Math.min(hi, b.hi)), x2 = X(Math.max(lo, b.lo)); if (x2 <= x1) return;
      ctx.fillStyle = OCE.alpha(b.c, 0.07); ctx.fillRect(x1, padT - 10, x2 - x1, base - padT + 10);
      if (x2 - x1 > 46) { ctx.fillStyle = OCE.alpha(b.c, 0.85); ctx.font = '600 10.5px ' + OCE.css('--sans'); ctx.textAlign = 'center'; ctx.fillText(b.name, (x1 + x2) / 2, padT - 14 + 10); }
    });

    // axis
    ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(padL, base + .5); ctx.lineTo(W - padR, base + .5); ctx.stroke();
    const step = o.step || OCE.niceStep(hi - lo, Math.max(4, Math.floor((W - padL - padR) / 70)));
    ctx.fillStyle = ink3; ctx.font = '11.5px ' + OCE.css('--mono'); ctx.textAlign = 'center';
    const dec = step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0;
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) {
      const x = X(v); ctx.strokeStyle = line; ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, base + 5); ctx.stroke();
      ctx.fillText((Math.abs(v) < 1e-9 ? 0 : v).toFixed(dec), x, base + 18);
    }
    if (!o.integrals && !o.compact) ctx.fillText(o.xlabel || 'δ (ppm)', W - padR - 34, base + 33);

    const lines = o.lines;
    const xs = OCE.evalLines(lines, hi, lo, Math.round((W - padL - padR) * 2));
    // per-group curves
    const groups = {}; lines.forEach(l => { (groups[l.si] = groups[l.si] || []).push(l); });
    const curves = {}; let ymax = 1e-9;
    Object.keys(groups).forEach(k => {
      const ls = groups[k]; const ys = xs.map(x => { let s = 0; for (const l of ls) { const amp = l.area / (Math.PI * l.w); s += amp * OCE.lor(x, l.ppm, l.w); } return s; });
      curves[k] = ys; ys.forEach(y => { if (Math.abs(y) > ymax) ymax = Math.abs(y); });
    });
    if (o.ymax) ymax = o.ymax;
    const tot = xs.map((_, i) => Object.keys(curves).reduce((s, k) => s + curves[k][i], 0));
    const amp = o.dept ? (base - padT) * 0.42 : (base - padT) * (o.insets ? 0.66 : 0.92);
    const y0 = o.dept ? padT + (base - padT) / 2 + (o.insets ? 20 : 0) : base;
    const Y = y => y0 - y / ymax * amp * (o.vscale || 1);
    if (o.dept) { ctx.strokeStyle = OCE.alpha(ink3.startsWith('#') ? ink3 : '#888888', .35); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(padL, y0); ctx.lineTo(W - padR, y0); ctx.stroke(); ctx.setLineDash([]); }

    ctx.save(); ctx.beginPath(); ctx.rect(padL, 0, W - padL - padR, H); ctx.clip();
    if (o.colorize) {
      Object.keys(curves).forEach(k => {
        const g = groups[k][0].g, sel = o.selected === +k;
        const c = g === '_solv' ? (ink3.startsWith('#') ? ink3 : '#8a90a0') : window.groupColor(o.mol, g);
        if (sel) { ctx.beginPath(); xs.forEach((x, i) => { const px = X(x), py = Y(curves[k][i]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.lineTo(X(xs[xs.length - 1]), y0); ctx.lineTo(X(xs[0]), y0); ctx.closePath(); ctx.fillStyle = OCE.alpha(c, .18); ctx.fill(); }
        ctx.strokeStyle = c; ctx.lineWidth = sel ? 2 : 1.4;
        ctx.beginPath(); let started = false;
        xs.forEach((x, i) => { const y = curves[k][i]; if (Math.abs(y) < ymax * 0.0015) { if (started) { ctx.lineTo(X(x), Y(0)); ctx.stroke(); ctx.beginPath(); started = false; } return; } const px = X(x), py = Y(y); if (!started) { ctx.moveTo(px, Y(0)); started = true; } ctx.lineTo(px, py); });
        ctx.strokeStyle = c; ctx.lineWidth = sel ? 2 : 1.4; ctx.stroke();
      });
      ctx.strokeStyle = OCE.alpha('#000000', 0);
    } else {
      ctx.beginPath(); xs.forEach((x, i) => { const px = X(x), py = Y(tot[i]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
      ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.stroke();
    }
    // baseline
    ctx.strokeStyle = OCE.alpha('#808080', .5); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(padL, y0 + .5); ctx.lineTo(W - padR, y0 + .5); ctx.stroke();

    const geo = { X, P, Y, padL, padR, padT, base, W, H, peaks: [], boxes: [] };
    const sans = OCE.css('--sans'), mono = OCE.css('--mono');
    // integrals: trace rising over each signal, value written under the axis
    if (o.integrals) {
      Object.keys(groups).filter(k => +k >= 0).forEach(k => {
        const ls = groups[k]; const sig = o.mol.h1[+k];
        const span = Math.max(...ls.map(l => l.w)) * 8 + 0.01;
        const a = Math.max(...ls.map(l => l.ppm)) + span, b = Math.min(...ls.map(l => l.ppm)) - span;
        if (b > hi || a < lo) return;
        const totalArea = ls.reduce((s, l) => s + l.area, 0), N = 140;
        const hmax = (base - padT) * (o.insets ? 0.30 : 0.42) * sig.n / o.maxN, yb = base - 6;
        ctx.beginPath();
        for (let i = 0; i <= N; i++) { const x = a - (a - b) * i / N; let s = 0; ls.forEach(l => s += l.area * (0.5 + Math.atan((l.ppm - x) / l.w) / Math.PI)); const px = X(x), py = yb - s / totalArea * hmax; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.strokeStyle = OCE.alpha(acc.startsWith('#') ? acc : '#4f46e5', .8); ctx.lineWidth = 1.5; ctx.setLineDash([]); ctx.stroke();
        ctx.fillStyle = acc; ctx.font = '700 11.5px ' + mono; ctx.textAlign = 'center';
        ctx.fillText(sig.n + 'H', X((a + b) / 2), base + 34);
      });
    }
    // peak positions (for hit tests) + labels or expansion insets
    const sigKeys = Object.keys(groups).filter(k => +k >= 0);
    const pk = sigKeys.map(k => {
      const ls = groups[k]; const tot = ls.reduce((s, l) => s + Math.abs(l.area), 0);
      const cx = ls.reduce((s, l) => s + l.ppm * Math.abs(l.area), 0) / tot;
      let v = 0; curves[k].forEach(y => { if (Math.abs(y) > Math.abs(v)) v = y; });
      return { k: +k, ls, cx, v };
    }).filter(p => p.cx <= hi && p.cx >= lo).sort((a, b) => b.cx - a.cx);
    pk.forEach(p => geo.peaks.push({ si: p.k, x: X(p.cx), y: Y(p.v), ppm: p.cx }));
    if (o.insets && pk.length) {
      const bw = Math.min(118, (W - padL - padR) / pk.length - 8), bh = 64, by = padT - 8;
      // lay boxes left→right, avoiding overlap
      let xs2 = pk.map(p => X(p.cx) - bw / 2);
      for (let i = 0; i < xs2.length; i++) { xs2[i] = Math.max(padL, Math.min(W - padR - bw, xs2[i])); if (i && xs2[i] < xs2[i - 1] + bw + 6) xs2[i] = xs2[i - 1] + bw + 6; }
      for (let i = xs2.length - 1; i >= 0; i--) { if (xs2[i] > W - padR - bw) xs2[i] = W - padR - bw; if (i < xs2.length - 1 && xs2[i] > xs2[i + 1] - bw - 6) xs2[i] = xs2[i + 1] - bw - 6; }
      pk.forEach((p, i) => {
        const bx = xs2[i], c = o.colorize ? window.groupColor(o.mol, p.ls[0].g) : ink, sel = o.selected === p.k;
        const maxOff = Math.max(...p.ls.map(l => Math.abs(l.ppm - p.cx))), wmax = Math.max(...p.ls.map(l => l.w));
        const half = Math.max(maxOff + 4 * wmax, o.minHalf || 0.02);
        ctx.fillStyle = OCE.css('--card'); ctx.strokeStyle = sel ? c : line; ctx.lineWidth = sel ? 2 : 1;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 8) : ctx.rect(bx, by, bw, bh); ctx.fill(); ctx.stroke();
        // connector
        ctx.strokeStyle = OCE.alpha(c.startsWith('#') ? c : '#888888', .45); ctx.setLineDash([2, 3]); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(bx + bw / 2, by + bh); ctx.lineTo(X(p.cx), Math.max(by + bh + 2, Y(p.v) - 4)); ctx.stroke(); ctx.setLineDash([]);
        // mini multiplet
        const M = 160, pts = []; let m = 0;
        for (let j = 0; j <= M; j++) { const x = p.cx + half - 2 * half * j / M; let s = 0; p.ls.forEach(l => s += l.area / (Math.PI * l.w) * OCE.lor(x, l.ppm, l.w)); pts.push(s); if (s > m) m = s; }
        p.ls.forEach(l => { let s = 0; p.ls.forEach(q => s += q.area / (Math.PI * q.w) * OCE.lor(l.ppm, q.ppm, q.w)); if (s > m) m = s; });
        ctx.beginPath(); pts.forEach((s, j) => { const px = bx + 6 + (bw - 12) * j / M, py = by + bh - 18 - s / m * (bh - 26); j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
        ctx.strokeStyle = c; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.fillStyle = c; ctx.font = '600 10.5px ' + mono; ctx.textAlign = 'center';
        ctx.fillText(o.labelFn ? o.labelFn(p.k, p.cx) : p.cx.toFixed(2), bx + bw / 2, by + bh - 5);
        geo.boxes.push({ si: p.k, x: bx, y: by, w: bw, h: bh });
      });
    } else if (o.labels) {
      const placed = [];
      [...pk].sort((a, b) => X(a.cx) - X(b.cx)).forEach(p => {
        const py = Y(p.v);
        ctx.fillStyle = o.colorize ? window.groupColor(o.mol, p.ls[0].g) : ink;
        ctx.font = '600 11.5px ' + mono; ctx.textAlign = 'center';
        let ty = p.v < 0 ? py + 16 : Math.max(padT - 2, py - 8);
        const txt = o.labelFn ? o.labelFn(p.k, p.cx) : p.cx.toFixed(2), tw = ctx.measureText(txt).width + 4;
        let guard = 0;
        while (placed.some(q => Math.abs(q.x - X(p.cx)) < (q.w + tw) / 2 && Math.abs(q.y - ty) < 12) && guard++ < 8) ty += p.v < 0 ? 12 : -12;
        ctx.fillText(txt, X(p.cx), ty);
        placed.push({ x: X(p.cx), y: ty, w: tw });
      });
    }
    ctx.restore();
    function curvesMax(ys) { let v = 0; ys.forEach(y => { if (Math.abs(y) > Math.abs(v)) v = y; }); return { v }; }
    geo.curves = curves; geo.xs = xs; geo.groups = groups;
    return geo;
  };

  /* ---------- IR simulation ---------- */
  OCE.irAbs = function (mol, wn, resFactor) {
    let A = 0;
    for (const b of mol.ir) {
      const w = b.width * 1.6 * (resFactor || 1) / 2;
      const g = Math.exp(-Math.pow(wn - b.w, 2) / (2 * w * w / 1.4));
      const l = w * w / ((wn - b.w) * (wn - b.w) + w * w);
      A += b.i * 1.4 * (0.6 * g + 0.4 * l);
    }
    return A;
  };
  OCE.drawIR = function (cv, o) {
    const { ctx, W, H } = OCE.canvas(cv);
    const ink = OCE.css('--ink'), ink3 = OCE.css('--ink3'), line = OCE.css('--line'), acc = OCE.css('--accent');
    const padL = o.padL ?? 44, padR = o.padR ?? 18, padT = o.padT ?? 24, padB = o.padB ?? 38;
    const [hi, lo] = o.range || [4000, 450];
    const X = w => padL + (hi - w) / (hi - lo) * (W - padL - padR);
    const Wn = x => hi - (x - padL) / (W - padL - padR) * (hi - lo);
    const base = H - padB, top = padT;
    const Y = T => base - T * (base - top);
    ctx.clearRect(0, 0, W, H);
    if (o.regions) o.regions.forEach(r => {
      const x1 = X(Math.min(hi, r.hi)), x2 = X(Math.max(lo, r.lo)); if (x2 <= x1) return;
      const on = o.activeRegion === r.id;
      ctx.fillStyle = OCE.alpha(r.c, on ? .2 : .08); ctx.fillRect(x1, top - 8, x2 - x1, base - top + 8);
      if (x2 - x1 > 40 && !o.compact) { ctx.fillStyle = OCE.alpha(r.c, .95); ctx.font = '600 10.5px ' + OCE.css('--sans'); ctx.textAlign = 'center'; ctx.fillText(r.short, (x1 + x2) / 2, base - 8); }
    });
    // grid + axes
    ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.font = '11px ' + OCE.css('--mono'); ctx.fillStyle = ink3;
    ctx.textAlign = 'right';
    [0, 25, 50, 75, 100].forEach(t => { const y = Y(t / 100); ctx.beginPath(); ctx.moveTo(padL, y + .5); ctx.lineTo(W - padR, y + .5); ctx.globalAlpha = t === 0 || t === 100 ? 1 : .5; ctx.stroke(); ctx.globalAlpha = 1; if (!o.compact || t % 50 === 0) ctx.fillText(t, padL - 6, y + 4); });
    ctx.save(); ctx.translate(12, (top + base) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('%T', 0, 0); ctx.restore();
    ctx.textAlign = 'center';
    const step = (hi - lo) > 2000 ? 500 : (hi - lo) > 800 ? 200 : 100;
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) { const x = X(v); ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, base + 5); ctx.stroke(); ctx.fillText(v, x, base + 18); }
    if (!o.compact) ctx.fillText('wavenumber (cm⁻¹)', W - padR - 62, base + 33);
    // curve
    const n = Math.round((W - padL - padR) * 1.5);
    ctx.beginPath();
    const pts = [];
    for (let i = 0; i <= n; i++) { const wn = hi - (hi - lo) * i / n; const T = Math.pow(10, -OCE.irAbs(o.mol, wn, o.res)) * 0.96 + 0.0; pts.push([X(wn), Y(T)]); }
    pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = o.color || ink; ctx.lineWidth = 1.6; ctx.stroke();
    if (o.overlay) {
      ctx.save(); ctx.beginPath();
      for (let i = 0; i <= n; i++) { const wn = hi - (hi - lo) * i / n; const T = Math.pow(10, -OCE.irAbs(o.overlay, wn, o.res)) * 0.96; i ? ctx.lineTo(X(wn), Y(T)) : ctx.moveTo(X(wn), Y(T)); }
      ctx.strokeStyle = o.overlayColor || '#0f9488'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    }
    // fill
    ctx.lineTo(X(lo), Y(1)); ctx.lineTo(X(hi), Y(1)); ctx.closePath(); ctx.fillStyle = OCE.alpha(o.colorHex || '#888888', .07); ctx.fill();
    // markers
    const geo = { X, Wn, Y, padL, padR, top, base, marks: [] };
    if (o.marks) {
      o.mol.ir.forEach((b, bi) => {
        if (b.w > hi || b.w < lo) return;
        const T = Math.pow(10, -OCE.irAbs(o.mol, b.w, o.res)) * 0.96; const x = X(b.w), y = Y(T);
        geo.marks.push({ bi, x, y });
        const on = o.selected === bi;
        ctx.beginPath(); ctx.arc(x, y, on ? 6 : 4, 0, 7); ctx.fillStyle = on ? acc : OCE.css('--card'); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = acc; ctx.stroke();
        if (b.i > 0.5 || on) { ctx.fillStyle = on ? acc : ink3; ctx.font = (on ? '700 ' : '600 ') + '11px ' + OCE.css('--mono'); ctx.fillText(b.w, x, y + 18); }
      });
    }
    return geo;
  };

  /* ---------- MS ---------- */
  OCE.drawMS = function (cv, o) {
    const { ctx, W, H } = OCE.canvas(cv);
    const ink = OCE.css('--ink'), ink3 = OCE.css('--ink3'), line = OCE.css('--line'), acc = OCE.css('--accent');
    const padL = o.padL ?? 44, padR = o.padR ?? 20, padT = o.padT ?? 26, padB = o.padB ?? 38;
    const peaks = o.peaks; const maxMz = o.maxMz || Math.max(...peaks.map(p => p.mz));
    const lo = o.minMz ?? 10, hi = o.hiMz ?? Math.ceil((maxMz + 12) / 10) * 10;
    const X = m => padL + (m - lo) / (hi - lo) * (W - padL - padR);
    const base = H - padB, Y = i => base - i / 100 * (base - padT);
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = line; ctx.fillStyle = ink3; ctx.font = '11px ' + OCE.css('--mono'); ctx.textAlign = 'right';
    [0, 25, 50, 75, 100].forEach(t => { const y = Y(t); ctx.globalAlpha = t ? .5 : 1; ctx.beginPath(); ctx.moveTo(padL, y + .5); ctx.lineTo(W - padR, y + .5); ctx.stroke(); ctx.globalAlpha = 1; if (!o.compact || t % 50 === 0) ctx.fillText(t, padL - 6, y + 4); });
    ctx.save(); ctx.translate(12, (padT + base) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('rel. abundance (%)', 0, 0); ctx.restore();
    ctx.textAlign = 'center';
    const step = o.step || OCE.niceStep(hi - lo, o.compact ? 5 : 10);
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) { const x = X(v); ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, base + 5); ctx.stroke(); ctx.fillText(o.tickFmt ? o.tickFmt(v) : v, x, base + 18); }
    if (!o.tickFmt && !o.compact) ctx.fillText('m/z', W - padR - 12, base + 33);
    const geo = { X, Y, base, bars: [] };
    const bw = o.barW || Math.max(2, Math.min(8, (W - padL - padR) / (hi - lo) * 0.55));
    peaks.forEach((p, i) => {
      const x = X(p.mz), y = Y(p.i); const on = o.selected === i;
      const c = p.color || (p.mz === o.M ? acc : (on ? acc : ink));
      ctx.fillStyle = on ? acc : c; ctx.globalAlpha = (o.selected != null && !on) ? .55 : 1;
      ctx.fillRect(x - bw / 2, y, bw, base - y); ctx.globalAlpha = 1;
      geo.bars.push({ i, x, y, w: Math.max(bw, 10) });
      if (p.i >= (o.labelMin ?? 8) || on || p.mz === o.M) { ctx.fillStyle = on ? acc : ink; ctx.font = (on ? '700 ' : '600 ') + '11.5px ' + OCE.css('--mono'); ctx.fillText(p.label || p.mz, x, y - 6); }
    });
    return geo;
  };

  /* isotope pattern for n Cl + m Br (+ C count for M+1) */
  OCE.isotopePattern = function (nC, nCl, nBr) {
    let dist = [1];
    const conv = (d, pat) => { const out = new Array(d.length + pat.length - 1).fill(0); d.forEach((a, i) => pat.forEach((b, j) => out[i + j] += a * b)); return out; };
    for (let i = 0; i < nCl; i++) dist = conv(dist, [0.7577, 0, 0.2423]);
    for (let i = 0; i < nBr; i++) dist = conv(dist, [0.5069, 0, 0.4931]);
    // carbon-13: M+1 ~ 1.1% per C (binomial up to 2)
    const p = 0.0107, c0 = Math.pow(1 - p, nC), c1 = nC * p * Math.pow(1 - p, nC - 1), c2 = nC * (nC - 1) / 2 * p * p * Math.pow(1 - p, nC - 2);
    dist = conv(dist, [c0, c1, c2]);
    const mx = Math.max(...dist); return dist.map(v => v / mx * 100);
  };
})();
