// Vial / tube rack generator for ruzx.github.io/lab-tools/
// Builds a watertight STL of a block with cylindrical pockets, entirely in the browser.
// Geometry: a grid of square cells (side = pitch), each with one round pocket (optional top chamfer),
// a flat border around the grid, flat bottom. Prints flat without supports.

(function (global) {
  "use strict";

  function buildRack(o) {
    const N = 64;                                  // segments per circle (multiple of 8)
    const p = o.pitch, r = o.hole / 2, H = o.height, F = o.height - o.depth;
    const ch = Math.min(o.chamfer, (p / 2 - r) * 0.8, o.depth * 0.5);
    const m = o.border, cols = o.cols, rows = o.rows;
    if (!(m > 0)) throw new Error("border must be > 0");
    const W = cols * p + 2 * m, D = rows * p + 2 * m;
    const tris = [];
    const T = (a, b, c) => tris.push([a, b, c]);
    const Q = (a, b, c, d) => { T(a, b, c); T(a, c, d); };
    const ang = (i) => Math.PI / 4 + (2 * Math.PI * i) / N;   // starts at a cell corner

    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const cx = m + p / 2 + i * p, cy = m + p / 2 + j * p;
      const rt = r + ch;
      // point where the ray from the centre meets the cell square
      const sq = (a) => { const c = Math.cos(a), s = Math.sin(a), t = (p / 2) / Math.max(Math.abs(c), Math.abs(s)); return [cx + c * t, cy + s * t, H]; };
      const ci = (a, rad, z) => [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, z];
      for (let k = 0; k < N; k++) {
        const a0 = ang(k), a1 = ang(k + 1);
        Q(ci(a0, rt, H), sq(a0), sq(a1), ci(a1, rt, H));                               // top face of the cell, facing up
        if (ch > 0) Q(ci(a0, rt, H), ci(a1, rt, H), ci(a1, r, H - ch), ci(a0, r, H - ch)); // chamfer cone
        Q(ci(a0, r, H - ch), ci(a1, r, H - ch), ci(a1, r, F), ci(a0, r, F));           // pocket wall, facing inwards
        T([cx, cy, F], ci(a0, r, F), ci(a1, r, F));                                    // pocket floor, facing up
      }
    }

    // border ring on top, between the outer rectangle and the subdivided grid outline:
    // collect grid-outline points in counter-clockwise order using the same projection as the cells
    const outline = [];
    const proj = (cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a), t = (p / 2) / Math.max(Math.abs(c), Math.abs(s)); return [cx + c * t, cy + s * t]; };
    const cell = (i, j) => [m + p / 2 + i * p, m + p / 2 + j * p];
    for (let i = 0; i < cols; i++) { const [cx, cy] = cell(i, 0); for (let k = N / 2; k < 3 * N / 4; k++) outline.push(proj(cx, cy, ang(k))); }          // bottom edge, left to right
    for (let j = 0; j < rows; j++) { const [cx, cy] = cell(cols - 1, j); for (let k = 3 * N / 4; k < N; k++) outline.push(proj(cx, cy, ang(k))); }       // right edge, bottom to top
    for (let i = cols - 1; i >= 0; i--) { const [cx, cy] = cell(i, rows - 1); for (let k = 0; k < N / 4; k++) outline.push(proj(cx, cy, ang(k))); }      // top edge, right to left
    for (let j = rows - 1; j >= 0; j--) { const [cx, cy] = cell(0, j); for (let k = N / 4; k < N / 2; k++) outline.push(proj(cx, cy, ang(k))); }         // left edge, top to bottom
    // split the outline into 4 sides at the grid corners and fan each side to the outer rectangle
    const corners = [[m, m], [W - m, m], [W - m, D - m], [m, D - m]];
    const outer = [[0, 0, H], [W, 0, H], [W, D, H], [0, D, H]];
    const near = (a, b) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
    const idx = corners.map((c) => outline.findIndex((q) => near(q, c)));
    for (let s = 0; s < 4; s++) {
      const a = idx[s], b = idx[(s + 1) % 4];
      const seg = []; for (let k = a; ; k = (k + 1) % outline.length) { seg.push(outline[k]); if (k === b) break; }
      const oA = outer[s], oB = outer[(s + 1) % 4];
      for (let k = 0; k < seg.length - 1; k++) T(oA, [...seg[k + 1], H], [...seg[k], H]);
      T(oA, oB, [...seg[seg.length - 1], H]);
    }

    // outer walls and bottom
    const b = [[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]], t = [[0, 0, H], [W, 0, H], [W, D, H], [0, D, H]];
    for (let s = 0; s < 4; s++) { const n = (s + 1) % 4; Q(b[s], b[n], t[n], t[s]); }
    Q(b[0], b[3], b[2], b[1]);
    return { tris, W, D, H };
  }

  function toSTL(tris, name) {
    const buf = new ArrayBuffer(84 + tris.length * 50);
    const dv = new DataView(buf);
    const header = ("rack " + (name || "")).slice(0, 80);
    for (let i = 0; i < header.length; i++) dv.setUint8(i, header.charCodeAt(i) & 0x7f);
    dv.setUint32(80, tris.length, true);
    let o = 84;
    for (const [a, b, c] of tris) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
      for (const x of [...n, ...a, ...b, ...c]) { dv.setFloat32(o, x, true); o += 4; }
      dv.setUint16(o, 0, true); o += 2;
    }
    return buf;
  }

  global.RackGen = { buildRack, toSTL };

  // ------------------------------------------------------------------ page
  if (typeof document === "undefined") return;
  const PRESETS = {
    "4ml": { label: "4 mL vial (15 mm)", hole: 15.8, pitch: 21, height: 28, depth: 25, cols: 5, rows: 4 },
    "8ml": { label: "8 mL vial (17 mm)", hole: 17.8, pitch: 23, height: 30, depth: 27, cols: 5, rows: 4 },
    "12ml": { label: "12 mL vial (19 mm)", hole: 19.8, pitch: 25.5, height: 33, depth: 30, cols: 5, rows: 4 },
    "20ml": { label: "20 mL scintillation vial (28 mm)", hole: 28.8, pitch: 34, height: 30, depth: 27, cols: 4, rows: 3 },
    "hplc": { label: "2 mL HPLC vial (12 mm)", hole: 12.6, pitch: 16, height: 22, depth: 19, cols: 8, rows: 5 },
    "nmr": { label: "5 mm NMR tube", hole: 5.6, pitch: 13, height: 40, depth: 38, cols: 8, rows: 2 },
    "falcon15": { label: "15 mL Falcon tube (17 mm)", hole: 17.8, pitch: 23, height: 45, depth: 42, cols: 5, rows: 3 },
  };
  function init() {
    const f = document.getElementById("rackgen");
    if (!f) return;
    const $ = (id) => document.getElementById(id);
    const sel = $("rg-preset");
    for (const [k, v] of Object.entries(PRESETS)) sel.add(new Option(v.label, k));
    const fields = ["hole", "pitch", "height", "depth", "cols", "rows", "border", "chamfer"];
    const read = () => { const o = Object.fromEntries(fields.map((k) => [k, parseFloat($("rg-" + k).value)])); o.cols = Math.round(o.cols); o.rows = Math.round(o.rows); return o; };
    const apply = (k) => { const p = PRESETS[k]; for (const key of fields) if (key in p) $("rg-" + key).value = p[key]; update(); };
    function check(o) {
      if (Object.values(o).some((x) => !isFinite(x))) return "Fill in all fields.";
      if (o.hole < 2 || o.hole > 80) return "Hole diameter should be 2–80 mm.";
      if (o.pitch < o.hole + 1.6) return "Spacing must be at least 1.6 mm larger than the hole, so the walls are printable.";
      if (o.depth <= 0) return "Depth must be more than 0.";
      if (o.depth > o.height - 0.8) return "Depth must be at least 0.8 mm less than the height (the floor).";
      if (o.cols < 1 || o.rows < 1 || o.cols * o.rows > 400) return "Use 1–400 places.";
      if (o.border < 1) return "Border should be at least 1 mm.";
      if (o.chamfer < 0) return "Chamfer cannot be negative.";
      return "";
    }
    function update() {
      const o = read(), err = check(o);
      $("rg-err").textContent = err;
      $("rg-dl").disabled = !!err;
      if (err) { $("rg-info").textContent = ""; return; }
      const W = o.cols * o.pitch + 2 * o.border, D = o.rows * o.pitch + 2 * o.border;
      $("rg-info").textContent = `${o.cols * o.rows} places · ${W.toFixed(1)} × ${D.toFixed(1)} × ${o.height} mm` + (W > 215 || D > 215 ? " · check that it fits your printer" : "");
      draw(o, W, D);
    }
    function draw(o, W, D) {
      const c = $("rg-canvas"), g = c.getContext("2d");
      const s = Math.min((c.width - 20) / W, (c.height - 20) / D);
      g.clearRect(0, 0, c.width, c.height);
      const ox = (c.width - W * s) / 2, oy = (c.height - D * s) / 2;
      const css = getComputedStyle(document.documentElement);
      g.fillStyle = css.getPropertyValue("--surface") || "#eee"; g.strokeStyle = css.getPropertyValue("--muted") || "#888"; g.lineWidth = 2;
      g.beginPath(); if (g.roundRect) g.roundRect(ox, oy, W * s, D * s, 8); else g.rect(ox, oy, W * s, D * s); g.fill(); g.stroke();
      for (let i = 0; i < o.cols; i++) for (let j = 0; j < o.rows; j++) {
        g.beginPath(); g.arc(ox + (o.border + o.pitch / 2 + i * o.pitch) * s, oy + (o.border + o.pitch / 2 + j * o.pitch) * s, (o.hole / 2) * s, 0, 2 * Math.PI); g.stroke();
      }
    }
    sel.addEventListener("change", () => apply(sel.value));
    f.addEventListener("input", (e) => { if (e.target !== sel) update(); });
    f.addEventListener("submit", (e) => e.preventDefault());
    matchMedia("(prefers-color-scheme:dark)").addEventListener("change", update);
    $("rg-dl").addEventListener("click", () => {
      const o = read();
      if (check(o)) return;
      const name = `rack_${o.cols}x${o.rows}_hole${o.hole}mm.stl`;
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([toSTL(buildRack(o).tris, name)], { type: "model/stl" })); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    });
    apply("4ml");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})(typeof window !== "undefined" ? window : globalThis);
