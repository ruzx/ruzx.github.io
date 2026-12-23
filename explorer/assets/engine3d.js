/* Tiny dependency-free 3D engine for the instrument lab (canvas 2D, painter's algorithm).
   Parts are built from primitive meshes; supports cutaway shells, transparency, picking,
   orbit/zoom, animated parts and particles. Works offline. */
(function () {
  const E = (window.E3 = {});
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]),
    norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  };
  E.V = V;

  /* rotation matrix from Euler (x, y, z), applied X then Y then Z */
  function rotM(r) {
    const [x, y, z] = r || [0, 0, 0];
    const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
    // R = Rz * Ry * Rx
    return [
      [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx],
      [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx],
      [-sy, cy * sx, cy * cx]];
  }
  const mv = (m, p) => [m[0][0] * p[0] + m[0][1] * p[1] + m[0][2] * p[2], m[1][0] * p[0] + m[1][1] * p[1] + m[1][2] * p[2], m[2][0] * p[0] + m[2][1] * p[1] + m[2][2] * p[2]];
  E.rotM = rotM; E.mv = mv;

  /* ---------- mesh builders (return arrays of [p0,p1,p2]) ---------- */
  const M = (E.mesh = {});
  M.box = function (w, h, d) {
    const x = w / 2, y = h / 2, z = d / 2;
    const P = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
    const f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]];
    const t = []; f.forEach(q => { t.push([P[q[0]], P[q[1]], P[q[2]]]); t.push([P[q[0]], P[q[2]], P[q[3]]]); }); return t;
  };
  /* cylinder / frustum along y. opts: {r2, seg, a0, a1 (angle range, cutaway), caps, inner (shell thickness → hollow)} */
  M.cyl = function (r, h, o = {}) {
    const r2 = o.r2 ?? r, seg = o.seg || 24, a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2, y0 = -h / 2, y1 = h / 2, t = [];
    const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
    const ring = (rr, y) => { const pts = []; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg; pts.push([rr * Math.cos(a), y, rr * Math.sin(a)]); } return pts; };
    const lo = ring(r, y0), hi = ring(r2, y1);
    for (let i = 0; i < seg; i++) { t.push([lo[i], hi[i], hi[i + 1]]); t.push([lo[i], hi[i + 1], lo[i + 1]]); }
    if (o.inner != null) {
      const li = ring(o.inner, y0), hii = ring(o.inner * (r2 / r), y1);
      for (let i = 0; i < seg; i++) { t.push([li[i], hii[i + 1], hii[i]]); t.push([li[i], li[i + 1], hii[i + 1]]); }
      for (let i = 0; i < seg; i++) { // annular caps
        t.push([hi[i], hii[i], hii[i + 1]]); t.push([hi[i], hii[i + 1], hi[i + 1]]);
        t.push([lo[i], lo[i + 1], li[i + 1]]); t.push([lo[i], li[i + 1], li[i]]);
      }
      if (!full) { // cut faces
        [0, seg].forEach(i => { t.push([lo[i], li[i], hii[i]]); t.push([lo[i], hii[i], hi[i]]); });
      }
    } else if (o.caps !== false) {
      const c0 = [0, y0, 0], c1 = [0, y1, 0];
      for (let i = 0; i < seg; i++) { t.push([c0, lo[i + 1], lo[i]]); t.push([c1, hi[i], hi[i + 1]]); }
    }
    return t;
  };
  M.sphere = function (r, seg = 16) {
    const t = [], P = (i, j) => { const th = Math.PI * i / seg, ph = 2 * Math.PI * j / seg; return [r * Math.sin(th) * Math.cos(ph), r * Math.cos(th), r * Math.sin(th) * Math.sin(ph)]; };
    for (let i = 0; i < seg; i++) for (let j = 0; j < seg; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); t.push([a, d, c]); t.push([a, c, b]); }
    return t;
  };
  /* sweep a circle of radius r along a polyline path */
  M.tube = function (path, r, sides = 8) {
    const t = []; let prevRing = null;
    for (let i = 0; i < path.length; i++) {
      const p = path[i], dir = V.norm(V.sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
      let up = Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const u = V.norm(V.cross(dir, up)), w = V.cross(dir, u), ring = [];
      for (let k = 0; k <= sides; k++) { const a = 2 * Math.PI * k / sides; ring.push(V.add(p, V.add(V.mul(u, r * Math.cos(a)), V.mul(w, r * Math.sin(a))))); }
      if (prevRing) for (let k = 0; k < sides; k++) { t.push([prevRing[k], ring[k], ring[k + 1]]); t.push([prevRing[k], ring[k + 1], prevRing[k + 1]]); }
      prevRing = ring;
    }
    return t;
  };
  E.helix = function (R, h, turns, n = 0, y0) { const pts = [], N = n || Math.round(turns * 28); for (let i = 0; i <= N; i++) { const a = 2 * Math.PI * turns * i / N; pts.push([R * Math.cos(a), (y0 ?? -h / 2) + h * i / N, R * Math.sin(a)]); } return pts; };
  E.spiral = function (R0, R1, turns, y, n = 0) { const pts = [], N = n || Math.round(turns * 40); for (let i = 0; i <= N; i++) { const a = 2 * Math.PI * turns * i / N, R = R0 + (R1 - R0) * i / N; pts.push([R * Math.cos(a), y + 0.02 * Math.sin(i / 3), R * Math.sin(a)]); } return pts; };
  M.torus = (R, r, seg = 28) => { const p = []; for (let i = 0; i <= seg; i++) { const a = 2 * Math.PI * i / seg; p.push([R * Math.cos(a), 0, R * Math.sin(a)]); } return M.tube(p, r, 8); };

  /* path helpers for particles */
  E.pathLen = p => { let L = 0; for (let i = 1; i < p.length; i++) L += V.len(V.sub(p[i], p[i - 1])); return L; };
  E.pathAt = function (p, u) {
    u = Math.max(0, Math.min(1, u)); const L = E.pathLen(p) * u; let acc = 0;
    for (let i = 1; i < p.length; i++) { const s = V.len(V.sub(p[i], p[i - 1])); if (acc + s >= L) return V.lerp(p[i - 1], p[i], (L - acc) / (s || 1)); acc += s; }
    return p[p.length - 1];
  };

  /* ---------- colour ---------- */
  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  E.hex = hex;

  /* ---------- scene / renderer ---------- */
  E.Scene = function (canvas, opts = {}) {
    const S = this; S.cv = canvas; S.parts = []; S.yaw = opts.yaw ?? -0.6; S.pitch = opts.pitch ?? 0.35; S.dist = opts.dist ?? 9;
    S.target = opts.target || [0, 0, 0]; S.hover = null; S.selected = null; S.t = 0; S.auto = false; S.labels = true; S.particles = () => [];
    S.bg = null; S.drawn = [];
    S.add = function (p) {
      p.local = p.tris; p.rot = p.rot || [0, 0, 0]; p.pos = p.pos || [0, 0, 0]; p.alpha = p.alpha ?? 1; p.rgb = hex(p.color || '#999999');
      p.world = null; S.parts.push(p); return p;
    };
    function worldTris(p) {
      let pos = p.pos, rot = p.rot, scale = 1;
      if (p.anim) { const a = p.anim(S.t) || {}; if (a.pos) pos = V.add(pos, a.pos); if (a.rot) rot = [rot[0] + a.rot[0], rot[1] + a.rot[1], rot[2] + a.rot[2]]; if (a.scale) scale = a.scale; }
      const m = rotM(rot), m2 = p.parentRot ? rotM(p.parentRot) : null;
      return p.local.map(tri => tri.map(v => { let w = mv(m, [v[0] * scale, v[1] * scale, v[2] * scale]); w = V.add(w, pos); if (m2) w = V.add(mv(m2, w), p.parentPos || [0, 0, 0]); return w; }));
    }
    S.prepare = function () { S.parts.forEach(p => { if (!p.anim) p.world = worldTris(p); p.center = null; }); };
    S.camera = function (shift = 0) {
      const cp = Math.cos(S.pitch), eye = V.add(S.target, [S.dist * cp * Math.sin(S.yaw), S.dist * Math.sin(S.pitch), S.dist * cp * Math.cos(S.yaw)]);
      const f = V.norm(V.sub(S.target, eye)), r = V.norm(V.cross(f, [0, 1, 0])), u = V.cross(r, f);
      return { eye: V.add(eye, V.mul(r, shift)), f, r, u };
    };
    /* stereo: 'off' | 'anaglyph' (red/cyan glasses) | 'sbs' (side-by-side, cross-eye or phone VR viewer) */
    S.stereo = 'off'; S.eyeSep = 0.065;
    S.render = function () {
      const rect = S.cv.getBoundingClientRect(), stereo = S.stereo, dpr = stereo === 'anaglyph' ? 1 : Math.min(1.5, window.devicePixelRatio || 1);
      if (S.cv.width !== Math.round(rect.width * dpr) || S.cv.height !== Math.round(rect.height * dpr)) { S.cv.width = Math.round(rect.width * dpr); S.cv.height = Math.round(rect.height * dpr); }
      const ctx = S.cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = rect.width, H = rect.height; ctx.clearRect(0, 0, W, H);
      const sep = S.eyeSep * S.dist;
      if (stereo === 'sbs') {
        [[-1, 0], [1, W / 2]].forEach(([e, ox]) => { ctx.save(); ctx.beginPath(); ctx.rect(ox, 0, W / 2, H); ctx.clip(); ctx.translate(ox, 0); S.drawView(ctx, W / 2, H, e * sep / 2, false); ctx.restore(); });
        ctx.strokeStyle = 'rgba(128,128,128,.4)'; ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); S.labelBoxes = []; return;
      }
      if (stereo === 'anaglyph') {
        const mk = () => { const c = document.createElement('canvas'); c.width = Math.round(W); c.height = Math.round(H); return c; };
        S._oL = S._oL && S._oL.width === Math.round(W) && S._oL.height === Math.round(H) ? S._oL : mk(); S._oR = S._oR && S._oR.width === Math.round(W) && S._oR.height === Math.round(H) ? S._oR : mk();
        const bg = document.body.classList.contains('dark') ? '#151b2b' : '#f4f3ef';
        [[S._oL, -1], [S._oR, 1]].forEach(([c, e]) => { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); S.drawView(x, W, H, e * sep / 2, false); });
        const a = S._oL.getContext('2d').getImageData(0, 0, S._oL.width, S._oL.height), b = S._oR.getContext('2d').getImageData(0, 0, S._oR.width, S._oR.height), d = a.data, e2 = b.data;
        for (let i = 0; i < d.length; i += 4) { d[i] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; d[i + 1] = e2[i + 1]; d[i + 2] = e2[i + 2]; d[i + 3] = 255; }
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(a, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (S.labels || S.hover || S.selected) S.drawView(ctx, W, H, 0, true, true); else S.labelBoxes = [];
        return;
      }
      S.drawView(ctx, W, H, 0, true);
    };
    S.drawView = function (ctx, W, H, shift, withLabels, labelsOnly) {
      const cam = S.camera(shift), fov = Math.min(W, H) * 1.25;
      const proj = w => { const d = V.sub(w, cam.eye); const z = V.dot(d, cam.f); return [W / 2 + V.dot(d, cam.r) / z * fov, H / 2 - V.dot(d, cam.u) / z * fov, z]; };
      const light = V.norm(V.add(V.mul(cam.r, -0.4), V.add(V.mul(cam.u, 0.8), V.mul(cam.f, -0.6))));
      const items = [];
      S.parts.forEach((p, pi) => {
        if (p.hidden) return;
        const wt = p.anim ? worldTris(p) : p.world;
        let cx = 0, cy = 0, cz = 0;
        const hl = (S.hover === p.id || S.selected === p.id) && p.id;
        const ex = (p.glow ? p.glow(S.t) : 0);
        wt.forEach(tri => {
          const n0 = V.cross(V.sub(tri[1], tri[0]), V.sub(tri[2], tri[0])); if (!p.double && V.dot(n0, V.sub(cam.eye, tri[0])) < 0) return;
          const n = V.norm(n0);
          const c = V.mul(V.add(V.add(tri[0], tri[1]), tri[2]), 1 / 3);
          const toCam = V.sub(cam.eye, c); let nd = V.dot(n, toCam);
          if (nd < 0 && !p.double) return;
          const nn = nd < 0 ? V.mul(n, -1) : n;
          const a = tri.map(proj); if (a.some(q => q[2] < 0.1)) return;
          const lam = 0.5 + 0.55 * Math.max(0, V.dot(nn, light)) + (p.emissive || 0) + ex;
          const spec = Math.pow(Math.max(0, V.dot(V.norm(V.add(light, V.norm(toCam))), nn)), 24) * (p.shiny ?? 0.25);
          let [r, g, b] = p.rgb;
          if (hl) { r = r * 0.7 + 255 * 0.3; g = g * 0.7 + 200 * 0.3; b = b * 0.7 + 60 * 0.3; }
          const col = `rgba(${Math.min(255, r * lam + 255 * spec) | 0},${Math.min(255, g * lam + 255 * spec) | 0},${Math.min(255, b * lam + 255 * spec) | 0},${p.alpha})`;
          items.push({ z: (a[0][2] + a[1][2] + a[2][2]) / 3 + (p.zBias || 0), a, col, pid: p.id, alpha: p.alpha, wire: p.wire });
        });
        if (!p.center) { wt.forEach(t => t.forEach(v => { cx += v[0]; cy += v[1]; cz += v[2]; })); const n = wt.length * 3 || 1; p.center = p.labelAt || [cx / n, cy / n, cz / n]; if (p.anim) p.center = null; }
      });
      S.particles(S.t).forEach(q => { const a = proj(q.p); if (a[2] > 0.1) items.push({ z: a[2] - 0.02, pt: a, r: (q.r || 0.04) * fov / a[2], col: q.c, glow: q.glow }); });
      items.sort((x, y) => y.z - x.z);
      if (!labelsOnly) S.drawn = items;
      if (!labelsOnly) for (const it of items) {
        if (it.pt) {
          if (it.glow) { const g = ctx.createRadialGradient(it.pt[0], it.pt[1], 0, it.pt[0], it.pt[1], it.r * 3); g.addColorStop(0, it.col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(it.pt[0], it.pt[1], it.r * 3, 0, 7); ctx.fill(); }
          ctx.fillStyle = it.col; ctx.beginPath(); ctx.arc(it.pt[0], it.pt[1], Math.max(1.2, it.r), 0, 7); ctx.fill(); continue;
        }
        const a = it.a; ctx.beginPath(); ctx.moveTo(a[0][0], a[0][1]); ctx.lineTo(a[1][0], a[1][1]); ctx.lineTo(a[2][0], a[2][1]); ctx.closePath();
        ctx.fillStyle = it.col; ctx.fill();
        if (it.alpha >= 0.99) { ctx.strokeStyle = it.col; ctx.lineWidth = 0.6; ctx.stroke(); }
      }
      // labels: callouts in left/right columns with leader lines
      S.labelBoxes = [];
      if (withLabels && (S.labels || S.hover || S.selected)) {
        ctx.font = '600 12px ' + (getComputedStyle(document.body).getPropertyValue('--sans') || 'sans-serif');
        const dark = document.body.classList.contains('dark');
        const L = [];
        S.parts.forEach(p => {
          if (!p.label || p.hidden || p.noLabel) return;
          const show = S.labels || S.hover === p.id || S.selected === p.id; if (!show) return;
          let c = p.labelAt || p.center; if (!c) { const wt = worldTris(p); let s = [0, 0, 0], n = 0; wt.forEach(t => t.forEach(v => { s = V.add(s, v); n++; })); c = V.mul(s, 1 / n); }
          if (p.labelOff) c = V.add(c, p.labelOff);
          const q = proj(c); if (q[2] < 0.1) return;
          L.push({ p, q, w: ctx.measureText(p.label).width + 16, on: S.hover === p.id || S.selected === p.id });
        });
        const top = 70, bot = H - 30, th = 22, gap = 5;
        ['L', 'R'].forEach(side => {
          const col = L.filter(l => (side === 'L') === (l.q[0] < W / 2)).sort((a, b) => a.q[1] - b.q[1]);
          let y = top; col.forEach(l => { l.y = Math.max(y, Math.min(bot - th, l.q[1] - th / 2)); y = l.y + th + gap; });
          for (let i = col.length - 1, lim = bot - th; i >= 0; i--) { if (col[i].y > lim) col[i].y = lim; lim = col[i].y - th - gap; }
          col.forEach(l => { l.x = side === 'L' ? 16 : W - 16 - l.w; l.side = side; });
        });
        L.forEach(l => {
          const ax = l.q[0], ay = l.q[1], lx = l.side === 'L' ? l.x + l.w : l.x, ly = l.y + th / 2;
          ctx.strokeStyle = l.on ? (dark ? '#fff' : '#1b1e27') : (dark ? 'rgba(200,205,220,.45)' : 'rgba(60,64,80,.38)'); ctx.lineWidth = l.on ? 1.6 : 1;
          ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + (l.side === 'L' ? 14 : -14), ly); ctx.lineTo(ax, ay); ctx.stroke();
          ctx.fillStyle = l.on ? '#f59e0b' : (dark ? '#e5e7eb' : '#1b1e27'); ctx.beginPath(); ctx.arc(ax, ay, l.on ? 3.5 : 2.5, 0, 7); ctx.fill();
          ctx.fillStyle = l.on ? '#1b1e27' : (dark ? 'rgba(29,33,43,.9)' : 'rgba(255,255,255,.92)');
          ctx.strokeStyle = l.on ? '#1b1e27' : 'rgba(120,120,140,.35)';
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(l.x, l.y, l.w, th, 11) : ctx.rect(l.x, l.y, l.w, th); ctx.fill(); ctx.stroke();
          ctx.fillStyle = l.on ? '#fff' : (dark ? '#eef0f5' : '#1b1e27'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(l.p.label, l.x + l.w / 2, l.y + th / 2 + 1);
          S.labelBoxes.push({ x: l.x, y: l.y, w: l.w, h: th, id: l.p.id });
        });
        ctx.textBaseline = 'alphabetic';
      }
    };
    S.pick = function (x, y) {
      for (const b of (S.labelBoxes || [])) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
      for (let i = S.drawn.length - 1; i >= 0; i--) {
        const it = S.drawn[i]; if (!it.a || !it.pid) continue; const [p0, p1, p2] = it.a;
        const d = (p1[1] - p2[1]) * (p0[0] - p2[0]) + (p2[0] - p1[0]) * (p0[1] - p2[1]);
        const l1 = ((p1[1] - p2[1]) * (x - p2[0]) + (p2[0] - p1[0]) * (y - p2[1])) / d, l2 = ((p2[1] - p0[1]) * (x - p2[0]) + (p0[0] - p2[0]) * (y - p2[1])) / d;
        if (l1 >= 0 && l2 >= 0 && l1 + l2 <= 1) { if (it.alpha < 0.3) continue; return it.pid; }
      }
      return null;
    };
    /* interaction */
    let drag = null, moved = false;
    canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: S.yaw, pitch: S.pitch }; moved = false; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) moved = true; S.yaw = drag.yaw - dx * 0.008; S.pitch = Math.max(-1.3, Math.min(1.45, drag.pitch + dy * 0.006)); return; }
      const id = S.pick(e.clientX - r.left, e.clientY - r.top); if (id !== S.hover) { S.hover = id; S.onHover && S.onHover(id); }
      canvas.style.cursor = id ? 'pointer' : 'grab';
    });
    canvas.addEventListener('pointerup', e => { const r = canvas.getBoundingClientRect(); if (!moved) { const id = S.pick(e.clientX - r.left, e.clientY - r.top); S.selected = id; S.onSelect && S.onSelect(id); } drag = null; });
    canvas.addEventListener('pointerleave', () => { S.hover = null; });
    canvas.addEventListener('wheel', e => { e.preventDefault(); S.dist = Math.max(2.5, Math.min(40, S.dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
    canvas.addEventListener('dblclick', () => { S.selected = null; S.onSelect && S.onSelect(null); });
  };
})();
