// Interactive plot: drag = select a range, right-drag = zoom, double click = show all, wheel = zoom at the pointer.
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const nice = (r) => { const p = 10 ** Math.floor(Math.log10(r)); const f = r / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };
export class Plot {
  constructor(cv, o = {}) {
    Object.assign(this, { cv, x: null, y: null, sel: null, series: [], sticks: null, marks: [], o, hover: null }); cv.tabIndex = 0; let d = null;
    const at = (e) => { const r = cv.getBoundingClientRect(), k = cv.clientWidth / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    cv.oncontextmenu = (e) => e.preventDefault();
    cv.onpointerdown = (e) => { if (!this.box) return; const [x, y] = at(e); d = { x, y, b: e.button, cur: x }; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => { const [x] = at(e); this.hover = x; if (!d && this.box && (this.series.length || this.sticks)) o.onhover?.(this.inv(x)); if (d) { d.cur = x; this.drag = Math.abs(x - d.x) > 4 ? { ...d } : null; } this.draw(); };
    cv.onpointerup = (e) => { if (!d) return; const [x] = at(e), a = this.inv(Math.min(d.x, x)), b = this.inv(Math.max(d.x, x)), moved = Math.abs(x - d.x) > 4, btn = d.b; d = this.drag = null;
      if (moved && btn === 2) { this.x = [a, b]; this.draw(); o.onzoom?.(); } else if (moved) { this.sel = [a, b]; this.draw(); o.onselect?.(this.sel, e); } else if (btn === 2) o.onmenu?.(e, this.inv(x)); else { o.onclick?.(this.inv(x), e); } };
    cv.onpointerleave = () => { this.hover = null; this.draw(); }; cv.ondblclick = () => { if (o.ondbl && this.sel) o.ondbl(this.sel); else this.full(); };
    cv.addEventListener("wheel", (e) => { if (!this.box) return; e.preventDefault(); const c = this.inv(at(e)[0]), k = e.deltaY > 0 ? 1.25 : 0.8, [a, b] = this.range(); this.x = this.lim([c - (c - a) * k, c + (b - c) * k]); this.draw(); }, { passive: false });
    cv.onkeydown = (e) => { const [a, b] = this.range(), w = b - a, m = { ArrowLeft: [a - w / 5, b - w / 5], ArrowRight: [a + w / 5, b + w / 5], "+": [a + w / 6, b - w / 6], "-": [a - w / 4, b + w / 4] }[e.key]; if (m) { this.x = this.lim(m); this.draw(); e.preventDefault(); } if (e.key === "Home") this.full(); };
    new ResizeObserver(() => this.draw()).observe(cv);
  }
  lim([a, b]) { const [A, B] = this.dom || [0, 1]; return [Math.max(A, a), Math.min(B, b)]; }
  range() { return this.x || this.dom || [0, 1]; }
  full() { this.x = null; this.draw(); }
  inv(px) { const [a, b] = this.range(), B = this.box; return a + (b - a) * Math.min(1, Math.max(0, (px - B.x) / B.w)); }
  draw() {
    const cv = this.cv, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; const dpr = Math.min(2, devicePixelRatio || 1) * (this.o.k || 1); if (cv.width !== Math.round(W * dpr)) cv.width = Math.round(W * dpr); if (cv.height !== Math.round(H * dpr)) cv.height = Math.round(H * dpr);
    const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); const B = (this.box = { x: 58, y: 26, w: W - 72, h: H - 62 }), [a, b] = this.range(), f = "system-ui,Segoe UI,Arial,sans-serif";
    c.fillStyle = "#1d2b3a"; c.font = `600 12px ${f}`; c.fillText(this.o.title || "", 10, 16, W - 20);
    if (!this.series.length && !this.sticks) { c.fillStyle = "#64748b"; c.font = `13px ${f}`; c.fillText(this.o.empty || "No data to display.", 14, 44, W - 28); return; }
    let lo = 0, hi = 1e-9; for (const s of this.series) for (const [t, y] of s.d) if (t >= a && t <= b) { if (y > hi) hi = y; if (y < lo) lo = y; } const st = this.sticks?.filter((p) => p.mz >= a && p.mz <= b); st?.forEach((p) => { if (p.I > hi) hi = p.I; });
    if (hi - lo < (this.o.minY || 0)) hi = lo + this.o.minY; hi += (hi - lo) * (st ? 0.24 : 0.1); if (lo < 0) lo -= (hi - lo) * 0.04; const X = (v) => B.x + (v - a) / (b - a) * B.w, Y = (v) => B.y + B.h - (v - lo) / (hi - lo) * B.h;
    c.strokeStyle = "#94a3b8"; c.lineWidth = 1; c.beginPath(); c.moveTo(B.x + 0.5, B.y); c.lineTo(B.x + 0.5, B.y + B.h + 0.5); c.lineTo(B.x + B.w, B.y + B.h + 0.5); c.stroke();
    c.font = `11px ${f}`; c.fillStyle = "#475569"; const ty = nice((hi - lo) / Math.max(2, B.h / 32)), e = hi > 9999 ? Math.floor(Math.log10(hi)) : 0, nd = Math.max(0, -Math.floor(Math.log10(ty / 10 ** e) + 1e-9)); c.textAlign = "right"; for (let v = Math.ceil(lo / ty) * ty; v < hi; v += ty) { c.fillText((v / 10 ** e).toFixed(nd), B.x - 6, Y(v) + 4); c.fillStyle = "#e8edf3"; c.fillRect(B.x + 1, Y(v), B.w, 1); c.fillStyle = "#475569"; } if (e) { c.textAlign = "left"; c.fillText("×10" + String(e).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]), 8, B.y + 6); }
    const tx = nice((b - a) / Math.max(3, B.w / 80)), nx = Math.max(0, -Math.floor(Math.log10(tx) + 1e-9)); c.textAlign = "center"; for (let v = Math.ceil(a / tx) * tx; v <= b + 1e-9; v += tx) { c.fillRect(X(v), B.y + B.h, 1, 4); c.fillText(v.toFixed(nx), X(v), B.y + B.h + 16); } c.fillText(this.o.xl || "", B.x + B.w / 2, H - 5);
    c.save(); c.beginPath(); c.rect(B.x, B.y - 4, B.w, B.h + 6); c.clip();
    for (const s of this.series) { if (s.fill) { c.fillStyle = s.fill; for (const p of s.peaks || []) { c.beginPath(); c.moveTo(X(s.d[p.a][0]), Y(p.ya)); for (let i = p.a; i <= p.b; i++) c.lineTo(X(s.d[i][0]), Y(s.d[i][1])); c.lineTo(X(s.d[p.b][0]), Y(p.yb)); c.fill(); } } c.strokeStyle = s.col || "#1f5fa8"; c.lineWidth = 1.4; c.beginPath(); let k = 0; for (const [t, y] of s.d) { if (t < a - 0.1 || t > b + 0.1) continue; k++ ? c.lineTo(X(t), Y(y)) : c.moveTo(X(t), Y(y)); } c.stroke();
      if (s.peaks) { c.font = `600 11px ${f}`; c.fillStyle = "#1d2b3a"; c.textAlign = "center"; let last = -99; for (const p of s.peaks) { if (p.t < a || p.t > b) continue; const x = X(p.t), y = Math.max(B.y + 9, Y(Math.max(...s.d.slice(p.a, p.b).map((q) => q[1]))) - 5); if (x - last < 30) continue; last = x; c.fillText(p.t.toFixed(2), x, y); } } }
    if (st) {
      const narrow = b - a < 4, lab = []; if (narrow) { c.strokeStyle = "#1f5fa8"; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i <= B.w; i++) { const m = a + (b - a) * i / B.w; let y = 0; for (const p of this.sticks) { const w = p.mz / 20000 / 2.355; if (Math.abs(p.mz - m) < 6 * w) y += p.I * Math.exp(-(((m - p.mz) / w) ** 2) / 2); } i ? c.lineTo(B.x + i, Y(y)) : c.moveTo(B.x, Y(y)); } c.stroke(); }
      else for (const p of st) { c.fillStyle = p.hit ? "#c2410c" : "#1f5fa8"; const x = Math.round(X(p.mz)); c.fillRect(x - (p.hit ? 1 : 0.5), Y(p.I), p.hit ? 2 : 1.2, Y(0) - Y(p.I)); }
      c.textAlign = "center"; for (const p of [...st].sort((q, r) => (r.hit ? 1e12 : 0) + r.I - (q.hit ? 1e12 : 0) - q.I)) { if (p.I < hi * 0.012 && !p.hit) continue; const s = p.mz.toFixed(4) + (p.sat ? " *" : ""), x = X(p.mz), y = Y(p.I) - 5, w = 27, up = p.hit ? 26 : 13; if (lab.some((q) => Math.abs(q[0] - x) < 2 * w && Math.abs(q[1] - y) < 26) || lab.length > 26) continue; lab.push([x, y]); c.font = `${p.hit ? 700 : 500} 11px ${f}`; c.fillStyle = p.hit ? "#9a3412" : "#1d2b3a"; const xx = Math.min(B.x + B.w - 26, Math.max(B.x + 26, x)); if (p.hit) c.fillText(p.hit, xx, y - 12); c.fillText(s, xx, y); }
    }
    for (const m of this.marks) if (m >= a && m <= b) { c.fillStyle = "#0f766e55"; c.fillRect(X(m), B.y, 2, B.h); }
    const sl = this.drag ? [this.inv(Math.min(this.drag.x, this.drag.cur)), this.inv(Math.max(this.drag.x, this.drag.cur))] : this.sel; if (sl) { c.fillStyle = this.drag?.b === 2 ? "#64748b33" : "#0d948833"; c.fillRect(X(sl[0]), B.y, X(sl[1]) - X(sl[0]), B.h); c.fillStyle = "#0f766e"; if (this.drag?.b !== 2) { c.fillRect(X(sl[0]), B.y, 1, B.h); c.fillRect(X(sl[1]), B.y, 1, B.h); } }
    c.restore(); if (this.hover > B.x && this.hover < B.x + B.w) { const v = this.inv(this.hover); let y = null; if (st) { const p = st.filter((q) => Math.abs(X(q.mz) - this.hover) < 7).sort((q, r) => r.I - q.I)[0]; if (p) y = `m/z ${p.mz.toFixed(4)}   ${p.I.toExponential(2)}${p.sat ? "  * saturated" : ""}`; } else { const q = this.series[0].d; let i = q.findIndex((z) => z[0] >= v); if (i >= 0) y = `${v.toFixed(3)} min   ${q[i][1] > 9999 ? q[i][1].toExponential(2) : q[i][1].toFixed(1)}`; } if (y) { c.font = `600 11px ${f}`; c.textAlign = "right"; const w = c.measureText(y).width; c.fillStyle = "#fffffff0"; c.fillRect(W - w - 16, 4, w + 10, 17); c.fillStyle = "#0f766e"; c.fillText(y, W - 10, 16); } }
    c.textAlign = "left";
  }
}
/** changes only what differs, so a button does not vanish under the mouse when a number next to it changes */
export function morph(el, html) {
  const t = document.createElement("template"); t.innerHTML = html;
  const sync = (a, b) => { const A = [...a.childNodes], B = [...b.childNodes]; B.forEach((n, i) => { const o = A[i]; if (!o) return a.append(n); if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || o.dataset?.p !== n.dataset?.p || o.dataset?.do !== n.dataset?.do) return o.replaceWith(n); if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; } if (n.nodeType !== 1) return; for (const x of [...o.attributes]) if (!n.hasAttribute(x.name) && !(x.name === "class")) o.removeAttribute(x.name); for (const x of n.attributes) if (o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value); if (!n.hasAttribute("class") && o.hasAttribute("class") && !o.classList.contains("hl")) o.removeAttribute("class"); sync(o, n); }); A.slice(B.length).forEach((x) => x.remove()); };
  sync(el, t.content);
}
