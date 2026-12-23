// The instrument itself: pump, sampler, column, UV detector, ion source, mass axis, faults. Time runs in seconds. No page code in here.
import * as X from "./chem.js";
import { COMPOUNDS, SAMPLES, SOLVENTS, BOTTLES, COLUMNS, METHODS } from "./samples.js";
const clone = (o) => JSON.parse(JSON.stringify(o)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const hash = (n) => { let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
export const norm = (n) => Math.sqrt(-2 * Math.log(hash(n * 2 + 1) + 1e-9)) * Math.cos(6.283185 * hash(n * 2 + 2));
const CH = ["A", "B", "C", "D"], tab = (t, x) => { const i = clamp(Math.floor(x * 5), 0, 4), u = x * 5 - i; return t[i] + (t[i + 1] - t[i]) * u; };
const ETA = { A: [0.89, 0.98, 0.87, 0.68, 0.5, 0.35], B: [0.89, 1.32, 1.57, 1.42, 1.02, 0.55], D: [0.89, 1.7, 2.4, 2.5, 2.3, 2.05] };
export function viscosity(c, T) { const o = c.A + c.B + c.D, x = o / 100; let e = o ? (c.A * tab(ETA.A, x) + c.B * tab(ETA.B, x) + c.D * tab(ETA.D, x)) / o : 0.89; return e * Math.exp(-0.019 * (T - 25)); }
export const strength = (c) => (c.A + 0.75 * c.B + 1.2 * c.D) / 100;
export function compAt(m, t) { const g = m.grad; if (!g.length) return { A: m.A, B: m.B, C: m.C, D: m.D }; if (t <= g[0][0]) return obj(g[0]); for (let i = 1; i < g.length; i++) if (t <= g[i][0]) { const u = (t - g[i - 1][0]) / (g[i][0] - g[i - 1][0] || 1); return obj(g[i - 1].map((v, k) => v + (g[i][k] - v) * u)); } return obj(g[g.length - 1]); }
const obj = (r) => ({ A: r[1], B: r[2], C: r[3], D: r[4] });
export const SAT = 2.5e7, RES = 20000;
const REF = { Positive: [["C5H4N4", "[M+H]+", 1], ["C18H18O6N3P3F24", "[M+H]+", 1.4]], Negative: [["C5H4N4", "[M-H]-", 1], ["C18H18O6N3P3F24", "[M+HCOO]-", 1.2]] };
export const TUNE = { Positive: [118.0863, 322.0481, 622.029, 922.0098, 1221.9906, 1521.9715], Negative: [112.9856, 301.9981, 601.979, 1033.9881, 1333.9689, 1633.9498] };

export function createSim({ ms = true, seed = 1, start = 8 * 3600 + 50 * 60, fault = null } = {}) {
  const s = {
    ms, seed, t: start, t0: start, rnd: seed * 1000, log: [], files: [], vials: {}, drawer: 0, held: null, running: null, queue: [], error: null,
    methods: clone(METHODS), method: clone(METHODS[0]), loaded: METHODS[0].name, dirty: false,
    on: false, onAt: 0, lamp: false, lampAt: 0, purge: false, purging: null, flow: 0, bar: 0, comp: { A: 0, B: 90, C: 10, D: 0 }, colT: 23, srcT: 120, gasF: 0, ripple: 0,
    solv: { A: 720, B: 640, C: 810, D: 480 }, air: {}, waste: 1900, wasteMax: 5000, frit: 1, dirt: 0, refIn: true, refMl: 60, tuneMl: 45, needle: true,
    cal: { Positive: { off: 7.8, at: start - 6.2 * 86400 }, Negative: { off: -6.1, at: start - 6.2 * 86400 } }, tune: null, tuneSaved: true, residue: [{ c: "tea", n: 0.02, keep: 0.985 }], book: [], fault,
  };
  if (fault === "air") s.air.C = true, s.air.A = true; if (fault === "ref") s.refIn = false; if (fault === "frit") s.frit = 5.2; if (fault === "dirt") s.dirt = 0.93; if (fault === "empty") s.solv.A = 4, s.solv.B = 4; if (fault === "waste") s.waste = 4995;
  s.emit = (type, d = {}) => { s.log.push({ type, t: s.t, ...d }); s.onevent?.(type, d); };
  s.method = clone(METHODS[2]); s.loaded = s.method.name; if (!ms) s.methods = s.methods.filter((x) => x.col !== 3);
  Object.assign(s.vials, { "P2-B2": { sample: "blank", conc: 0, solvent: "meoh", filtered: true, own: "shared" }, "P3-C4": { sample: "blank", conc: 0, solvent: "acn", filtered: true, own: "R.L." }, "P3-C5": { sample: "blank", conc: 0, solvent: "acn", filtered: true, own: "R.L." } });
  return s;
}
export const clock = (t) => { const d = Math.floor(t) % 86400; return `${String(Math.floor(d / 3600)).padStart(2, "0")}:${String(Math.floor(d / 60) % 60).padStart(2, "0")}`; };

/* ---- what each module says about itself ---- */
export function status(s) {
  const r = s.running, up = s.on ? s.t - s.onAt : 0, busy = r && r.phase !== "queued", st = (ready, why) => (!s.on ? ["standby", "Standby"] : s.error ? ["wait", "Not ready"] : !ready ? ["wait", why] : busy ? ["run", { run: "Run", post: "Post run" }[r.phase] || "Prerun"] : ["idle", "Idle"]);
  const o = {
    sampler: s.drawer ? ["wait", "Drawer open"] : st(true), pump: s.purge ? ["wait", "Purge valve open"] : st(up > 25, "Starting"), column: st(Math.abs(s.colT - s.method.colT) < 1.5, "Heating"), dad: st(s.lamp && s.t - s.lampAt > 60, s.lamp ? "Lamp igniting" : "Lamp off"),
  };
  if (s.ms) o.qtof = s.vac > s.t ? ["wait", "Vacuum recovering"] : s.tune?.running ? ["run", "Calibrating"] : st(Math.abs(s.srcT - s.method.ms.gasT) < 8, "Source heating");
  if (s.error) o[s.error.module] = ["error", "Error"];
  return o;
}
export const ready = (s) => s.on && !s.error && Object.values(status(s)).every((x) => x[0] === "idle");
export function power(s, on) { if (on === s.on) return; s.on = on; if (on) { s.onAt = s.t; s.lamp = true; s.lampAt = s.t; } else { s.lamp = false; if (s.running) abort(s, "The instrument was switched off."); s.tune = null; } s.emit(on ? "on" : "off"); }
export function loadMethod(s, name) { const m = s.methods.find((x) => x.name === name); if (!m) return; s.method = clone(m); s.loaded = name; s.dirty = false; s.emit("method", { name }); }
export function saveMethod(s, name) { const m = { ...clone(s.method), name }; const i = s.methods.findIndex((x) => x.name === name); if (i >= 0) s.methods[i] = m; else s.methods.push({ ...m, own: true, info: "Saved by you." }); s.loaded = name; s.method.name = name; s.dirty = false; s.emit("saved", { name }); }

/* ---- time ---- */
export function step(s, dt) {
  while (dt > 0) { const d = Math.min(1, dt); tick(s, d); dt -= d; }
}
function tick(s, dt) {
  s.t += dt; const m = s.method, rr = s.running, k = (tau) => 1 - Math.exp(-dt / tau);
  const c = rr?.phase === "run" ? compAt(rr.m, (s.t - rr.t0) / 60 - 0.8) : compAt(m, 0);
  if (s.on && !s.error && !s.purging) { for (const q of CH) s.comp[q] += (c[q] - s.comp[q]) * k(6); s.flow += (m.flow - s.flow) * k(8); } else if (!s.purging) s.flow += (0 - s.flow) * k(3);
  s.colT += ((s.on ? m.colT : 23) - s.colT) * k(s.on ? 45 : 400);
  s.srcT += ((s.on ? m.ms.gasT : 120) - s.srcT) * k(s.on ? 40 : 300); s.gasF += ((s.on ? m.ms.gas : 3) - s.gasF) * k(4);
  if (s.purging) { const p = s.purging; s.flow = 5; for (const q of CH) s.comp[q] = q === p.ch ? 100 : 0; p.left -= dt; if (p.left <= 0) { s.air[p.ch] = false; s.purging = null; s.emit("purged", { ch: p.ch }); } }
  for (const q of CH) { const use = s.flow * s.comp[q] / 100 * dt / 60; s.solv[q] = Math.max(0, s.solv[q] - use); if (s.solv[q] <= 0.5 && use > 0) s.air[q] = true; }
  s.waste += s.flow * dt / 60;
  if (s.on && s.ms && m.ms.ref && s.refIn) s.refMl = Math.max(0, s.refMl - 0.05 * dt / 60);
  const bubbly = CH.some((q) => s.air[q] && s.comp[q] > 1), col = COLUMNS[m.col];
  s.ripple = bubbly ? 0.16 * Math.sin(s.t * 1.7) + 0.1 * norm(Math.floor(s.t * 2)) - 0.14 : 0.004 * norm(Math.floor(s.t));
  const want = s.purge ? 3 * s.flow : s.flow * viscosity(s.comp, 25) * 112 + s.flow * viscosity(s.comp, s.colT) * col.K * s.frit * (m.col === 3 ? 0 : 1);
  s.bar += (Math.max(0, want * (1 + s.ripple)) - s.bar) * k(4);
  if (s.on && !s.error && !s.purge) {
    if (s.bar > m.max) fail(s, "pump", `Pressure ${s.bar.toFixed(0)} bar is above the limit of ${m.max} bar. The pump has stopped.`);
    else if (m.min > 0 && s.t - s.onAt > 60 && s.bar < m.min) fail(s, "pump", `Pressure ${s.bar.toFixed(0)} bar is below the limit of ${m.min} bar. Is there a leak, air in a line, or an empty bottle?`);
    else if (s.waste >= s.wasteMax) fail(s, "pump", "Waste level sensor: the waste container is full. The pump has stopped.");
    else if (CH.some((q) => s.solv[q] <= 0 && s.comp[q] > 1)) fail(s, "pump", `Solvent ${CH.filter((q) => s.solv[q] <= 0 && s.comp[q] > 1).join(", ")} is empty. The pump has stopped.`);
  }
  if (s.tune) tuneTick(s, dt);
  if (rr) runTick(s, rr);
}
function fail(s, module, text) { s.error = { module, text }; s.emit("error", { module, text }); if (s.running) abort(s, text); s.queue = []; }
export function clearError(s) { s.error = null; s.bar = 0; s.flow = 0; s.emit("clear"); }

/* ---- mass calibration ---- */
export function tuneContext(s, open) { if (open) { s.tune = { pol: "Positive", cp: { Positive: true, Negative: false }, tof: false, quad: false, how: "", bottle: "", flow: "Waste", spray: 0, running: 0, done: {}, tab: "cal", off: {} }; s.emit("tune.open"); } else { s.tune = null; s.emit("tune.close"); } }
function tuneTick(s, dt) {
  const u = s.tune; if (!s.on || Math.abs(s.srcT - s.method.ms.gasT) > 40) { u.spray = 0; if (u.running) { u.running = 0; u.msg = "Stopped: the source is not ready."; } return; }
  u.spray = u.bottle ? Math.min(40, u.spray + dt) : 0;
  if (u.running) { s.tuneMl -= 0.03 * dt / 60; u.running -= dt; if (u.running <= 0) { const pol = u.list.shift(), c = s.cal[pol], before = c.off + drift(s, pol), chk = u.how === "check"; if (!chk) { s.cal[pol] = { off: 0.25 * norm(++s.rnd), at: s.t }; u.done[pol] = true; s.tuneSaved = false; } u.reports.push({ pol, before, at: s.t, chk, rows: TUNE[pol].map((m, i) => [m, before + 0.35 * norm(s.rnd + i + 40), 0.3 * norm(s.rnd + i + 9)]) }); if (u.list.length) { u.pol = u.list[0]; u.spray = 10; u.running = 170; } else { u.running = 0; u.report = u.reports; s.emit("tuned", { pol, chk }); } } }
}
export function startCal(s) {
  const u = s.tune; if (!u) return "";
  if (!s.on) return "The instrument is in standby. Switch it on in the Instrument Status window first.";
  if (u.how === "system") return "A system tune takes 45 to 60 minutes per polarity and changes the ion optics. Only the person responsible for the instrument does this.";
  if (u.quad) return "A quadrupole tune takes about 30 minutes and is only needed for MS/MS. Clear Quadrupole.";
  if (!u.tof || !u.how) return "Nothing is selected. Mark TOF, and choose Mass Calibration.";
  const list = Object.keys(u.cp).filter((p) => u.cp[p]); if (!list.length) return "Mark at least one polarity.";
  if (u.bottle !== "B") return "No calibrant ions found. Select calibrant bottle B, the tuning mix.";
  if (s.tuneMl < 1) return "No calibrant ions found: bottle B is empty.";
  if (u.spray < 25) return "Calibration failed: not all calibrant peaks were found. Wait until the peaks are visible and stable, then start again.";
  u.list = list; u.reports = []; u.report = null; if (u.pol !== list[0]) { u.pol = list[0]; u.spray = 25; } u.running = 150; u.msg = ""; s.emit("tune.start"); return "";
}
export const drift = (s, pol) => { const h = (s.t - s.cal[pol].at) / 3600; return h > 40 ? 0 : 0.8 * h + 1.6 * (1 - Math.exp(-Math.max(0, s.t - s.onAt) / 1500)) * (s.cal[pol].at > s.onAt ? 0.5 : 1); };

/* ---- run ---- */
export function startRun(s, r) {
  if (s.running) return s.running.phase === "post" ? "Post run: the column is still being equilibrated for the next injection." : "A run is already in progress.";
  if (!s.on) return "The instrument is in standby. Switch it on in the Instrument Status window, and wait until every module is idle.";
  if (s.error) return "There is an error. Read it in the Instrument Status window, solve the cause, and clear it.";
  if (s.drawer) return "The sampler cannot start: a drawer is open.";
  if (s.purge) return "The purge valve is open. The solvent would run straight to waste and never reach the detector.";
  if (s.tune?.running) return "A mass calibration is in progress.";
  if (!/^P[1-4]-[A-F][1-9]$/.test(r.pos)) return `“${r.pos}” is not a vial position. Write it like P1-A4: drawer 1, row A, column 4.`;
  if (!r.file.trim()) return "Enter a name for the data file.";
  if (s.files.some((f) => f.name === r.file && f.path === r.path)) return `“${r.file}” already exists in this folder. The instrument never overwrites data: choose a new name.`;
  if (!ready(s)) { const w = Object.entries(status(s)).find((x) => x[1][0] !== "idle"); return `Not ready yet: ${{ sampler: "sampler", pump: "pump", column: "column compartment", dad: "UV detector", qtof: "Q-TOF" }[w[0]]} says “${w[1][1]}”.`; }
  const m = clone(s.method); if (r.inj) m.inj = +r.inj;
  s.running = { ...r, m, dirty: s.dirty, phase: "draw", until: s.t + (m.wash ? 45 : 25), at: s.t }; s.emit("run.start", { pos: r.pos }); return "";
}
export function abort(s, why) { const r = s.running; s.running = null; s.queue = []; if (r?.file_ && r.phase === "run") { r.file_.end = (s.t - r.t0) / 60; r.file_.done = true; r.file_.aborted = true; } s.emit("run.abort", { why }); }
function runTick(s, r) {
  if (r.phase === "draw" && s.t >= r.until) {
    const v = s.vials[r.pos]; if (!v) { fail(s, "sampler", `Vial not found at ${r.pos}. Nothing was injected.`); return; }
    r.phase = "run"; r.t0 = s.t; r.file_ = simulate(s, v, r); s.files.push(r.file_); s.emit("inject", { file: r.file_ });
  } else if (r.phase === "run") {
    r.file_.end = Math.min(r.m.stop, (s.t - r.t0) / 60);
    r.bars.push([(s.t - r.t0) / 60, s.bar]);
    if (r.file_.end >= r.m.stop) { r.file_.done = true; const f = r.file_; if (r.m.post > 0) { r.phase = "post"; r.until = s.t + r.m.post * 60; } else s.running = null; s.emit("run.done", { file: f }); }
  } else if (r.phase === "post") { if (s.t >= r.until) { s.running = null; s.emit("post.done"); }
  }
}
/* retention: follow the compound through the column while the solvent changes */
export function retention(lc, m, col, slow = 1) {
  const F = m.flow * slow, t0 = col.V0 / F, tD = 0.8 / F; let x = 0, t = 0; const dt = Math.max(0.002, t0 / 400); let k = 0;
  while (x < 1 && t < 90) { k = 10 ** (lc[0] - lc[1] * strength(compAt(m, t - tD - x * t0)) - 0.006 * (m.colT - 30)); x += dt / (t0 * (1 + k)); t += dt; }
  return { t: t + 0.083 / F, k, t0: t0 + 0.083 / F, s: t0 * (1 + k) / Math.sqrt(col.N) };
}
export const SCAN = 1 / 60;
export function simulate(s, v, r) {
  const m = r.m, col = COLUMNS[m.col], id = ++s.rnd, smp = SAMPLES.find((q) => q.id === v.sample), F = m.flow, air = CH.some((q) => s.air[q] && (m[q] > 1 || m.grad.some((g) => g[CH.indexOf(q) + 1] > 1))), slow = air ? 0.86 + 0.05 * norm(id) : 1;
  const comps = [], M = m.ms, pol = M.pol;
  const put = (key, nmol, carry) => {
    const C = COMPOUNDS[key]; let t, sg, tau;
    if (m.col === 3) { t = 0.083 / (F * slow); sg = 0.012 / F; tau = (0.018 + 0.004 * m.inj) / F; if (key === "tea") { t = 0.09 / F; tau = 0.5; } }
    else { const q = retention(C.lc, m, col, slow); t = q.t; sg = Math.hypot(q.s, 0.02 / F + m.inj / 1000 / F / 3.5); tau = sg * 0.22; const heavy = nmol / (m.col === 1 ? 90 : 14); if (heavy > 1) tau += sg * Math.min(6, heavy); if (C.sticky) tau = Math.max(tau, sg * 4); if (v.solvent === "dcm") { sg *= 3; tau *= 6; } }
    if (v.solvent === "dcm" && m.col === 3) { sg *= 2.5; tau *= 5; }
    comps.push({ key, name: C.name, nmol, t, sg, tau, carry: !!carry });
  };
  for (const c in smp.comps) { const C = COMPOUNDS[c], f = X.parse(C.f), mw = X.avg(C.salt ? X.add(f, X.parse(C.salt)) : f); put(c, m.inj * v.conc * smp.comps[c] / mw * (v.solvent === "dcm" ? 0.35 : 1)); }
  for (const q of s.residue) { const out = q.n * (1 - (q.keep ?? 0.55)); q.n -= out; if (out > 1e-6) put(q.c, out, true); }
  s.residue = s.residue.filter((q) => q.n > 1e-6);
  for (const c in smp.comps) { const n = comps.find((q) => q.key === c && !q.carry).nmol * (COMPOUNDS[c].sticky ? 0.02 : 0.003) * (m.wash ? 1 : 4); const q = s.residue.find((z) => z.c === c); if (q) q.n += n; else s.residue.push({ c, n }); }
  if (smp.cloudy && !v.filtered && m.col !== 3) { s.frit = Math.min(6, s.frit * 1.7); s.emit("clog"); }
  if (smp.salt && v.conc >= 500) s.dirt = Math.min(0.9, s.dirt + 0.25);
  // ion source
  const wet = F * (100 - strength(m)) / 100, dry = clamp((M.gasT - 120) / 180, 0, 1) * clamp((M.gas + M.sheathF * 0.6 * clamp((M.sheathT - 100) / 250, 0, 1)) / (5 + 7 * F), 0, 1.1);
  const eff = dry * Math.exp(-(((M.neb - 35) / 32) ** 2)) * clamp((M.vcap - 1200) / 2000, 0, 1) * (M.vcap > 5000 ? 0.4 : 1) * (1 - s.dirt) * (M.stream === "MS" ? 1 : 0) * clamp(M.oct / 500, 0, 1) * (wet > 2 ? 0.6 : 1);
  const calErr = s.cal[pol].off + drift(s, pol), ref = s.ms && M.ref && s.refIn && s.refMl > 0.5 && M.stream === "MS";
  const file = { id, name: r.file, path: r.path, sampleName: r.name, comment: r.comment, pos: r.pos, m, vial: { ...v }, start: s.t, end: 0, done: false, comps, refs: ref ? REF[pol] : [], eff, err: ref ? 0.5 * norm(id + 77) + 0.3 + 0.18 * calErr : calErr, ref, lampAge: s.t - s.lampAt, air, pol, ms: s.ms, calibrated: s.t - s.cal[pol].at < 86400 / 2, bars: r.bars = [], ions: [] };
  if (s.ms) {
    const tr = (mz) => { const f = M.frag; return (f / (f + 45)) * (0.55 + 0.45 * clamp((f - 40) / (0.16 * mz + 20), 0, 1)) * (mz < 100 ? 0.4 : 1); };
    comps.forEach((c) => {
      const C = COMPOUNDS[c.key], f = X.parse(C.f), neg = pol === "Negative", set = (neg ? C.neg : C.pos) || {}, resp = (neg ? C.nresp : C.resp) || 0; if (!resp) return;
      const heat = clamp((M.gasT - 320) / 200, 0, 0.5) * 60, v50 = (neg ? C.nv50 ?? 300 : C.v50) - heat, keep = 1 / (1 + Math.exp((M.frag - v50) / (C.w || 22)));
      const push = (label, g, z, share, frag) => { const iso = X.pattern(g, z).filter((p) => p[0] >= M.lo && p[0] <= M.hi); if (iso.length) file.ions.push({ c, label, f: X.text(g), z, iso, share: share * resp * tr(iso[0][0]), frag }); };
      for (const a in set) { const io = X.ion(f, a); if (io) push(a, io.f, io.z, set[a] * (a === "[M+Na]+" || a === "[M+K]+" ? 1 : keep)); }
      const main = Object.keys(set).reduce((q, a) => q + (a.includes("Na") || a.includes("K") ? 0 : set[a]), 0);
      ((neg ? C.nfrag : C.frag) || []).forEach(([g, z]) => push("fragment", X.parse(g), z, main * (1 - keep) * 0.9, true));
    });
    file.refs.forEach(([g, a, k]) => { const io = X.ion(X.parse(g), a); if (io.mz <= M.hi && io.mz >= M.lo) file.ions.push({ ref: true, label: "reference", f: X.text(io.f), z: io.z, iso: io.iso, share: 1.6e5 * k * (1 - s.dirt * 0.8) * (s.srcT > 200 ? 1 : 0.3) }); });
  }
  return file;
}
const erfcx = (x) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))); return x >= 0 ? y : 2 * Math.exp(x * x) - y; };
/** peak with tail (exponentially modified Gaussian), area 1 per minute */
export function peak(t, c) { const { t: m, sg: s, tau } = c; if (tau < s * 0.05) return Math.exp(-(((t - m) / s) ** 2) / 2) / (s * 2.5066283); const g = Math.exp(-(((t - m) / s) ** 2) / 2), z = (s / tau - (t - m) / s) / Math.SQRT2; return z < -8 ? Math.exp((s * s) / (2 * tau * tau) - (t - m) / tau) / tau : g * erfcx(z) / (2 * tau); }
export const conc = (f, c, t) => c.nmol * peak(t, c) / f.m.flow; // µM in the detector
const bandUV = (uv, l) => uv.reduce((a, [m, e, w]) => a + e * Math.exp(-(((l - m) / w) ** 2)), 0);
/** UV signal in mAU at time t (min) and wavelength l */
export function uv(f, t, l, i = Math.round(t * 200)) {
  let a = 0; for (const c of f.comps) { const e = COMPOUNDS[c.key].uv; if (e.length) a += conc(f, c, t) * bandUV(e, l) * 1e-3; }
  const o = strength(compAt(f.m, t - 1.6 / f.m.flow)), o0 = strength(compAt(f.m, 0));
  a += (o - o0) * (l < 230 ? 28 : 4) + 14 * Math.exp(-(f.lampAge / 60 + t) / 7) - 14 * Math.exp(-(f.lampAge / 60) / 7); if (f.m.col === 3) a += 60 * Math.exp(-(((t - 0.085 / f.m.flow) / 0.02) ** 2)) * (l < 215 ? 1 : 0.02);
  else { const t0 = (COLUMNS[f.m.col].V0 + 0.083) / f.m.flow; a += 3 * Math.exp(-(((t - t0) / 0.05) ** 2)) - 2 * Math.exp(-(((t - t0 - 0.1) / 0.05) ** 2)); }
  a = 2200 * (1 - Math.exp(-Math.max(a, -5) / 2200)) + (a < -5 ? a + 5 : 0);
  return a + 0.05 * norm(f.id * 7919 + i * 31 + l) * (f.lampAge < 600 ? 2 : 1) + (f.air ? 1.6 * Math.sin(t * 95) + norm(i + l) * 0.7 : 0);
}
/** ion currents in one scan, before saturation */
function current(f, t) {
  let tot = 0; const cc = new Map(); f.comps.forEach((c) => { const q = conc(f, c, t - 0.02 / f.m.flow); cc.set(c, q); tot += q * (COMPOUNDS[c.key].resp || 0.1); });
  const sup = 1 / (1 + tot / 25);
  return f.ions.map((io) => (io.ref ? io.share * f.eff * (0.4 + 0.6 * sup) : 2e6 * cc.get(io.c) * io.share * f.eff * sup));
}
const satur = (I) => I / (1 + (I / SAT) ** 2) ** 0.5;
/** averaged spectrum between two times: [{mz, I, sat, ion, k}] */
export function spectrum(f, t1, t2) {
  if (!f.ms) return []; const a = Math.max(0, Math.round(t1 / SCAN)), b = Math.min(Math.floor(f.end / SCAN), Math.max(a, Math.round(t2 / SCAN))), acc = f.ions.map((io) => io.iso.map(() => [0, 0])); let n = 0;
  for (let i = a; i <= b; i++) { n++; current(f, i * SCAN).forEach((I, j) => f.ions[j].iso.forEach((p, q) => { const raw = I * p[1]; acc[j][q][0] += satur(raw); acc[j][q][1] = Math.max(acc[j][q][1], raw); })); }
  if (!n) return []; const out = [];
  f.ions.forEach((io, j) => io.iso.forEach((p, q) => { const I = acc[j][q][0] / n; if (I < 60) return; const over = Math.max(0, acc[j][q][1] / SAT - 0.5); out.push({ mz: p[0] * (1 + (f.err + norm(f.id * 131 + j * 17 + q) * (0.35 + 260 / Math.sqrt(I * n)) * 0.5 - Math.min(18, over * 5)) * 1e-6), I, sat: over > 0, ion: io, k: q }); }));
  for (let i = 0; i < 46; i++) { const mz = f.m.ms.lo + (f.m.ms.hi - f.m.ms.lo) * hash(f.id * 3 + i * 57) ** 2.4, I = 700 * f.eff * (0.3 + hash(i * 91 + 5)) ** 2; if (I > 60) out.push({ mz: Math.floor(mz) + 0.05 + 0.00045 * mz, I, noise: true }); }
  [["Positive", 149.0233, 2600], ["Positive", 391.2843, 4200], ["Positive", 279.1591, 1500], ["Negative", 255.233, 3800], ["Negative", 283.2643, 2600]].forEach(([p, mz, I]) => { if (p === f.pol && mz > f.m.ms.lo && mz < f.m.ms.hi) out.push({ mz: mz * (1 + f.err * 1e-6), I: I * f.eff, bg: true }); });
  out.sort((x, y) => x.mz - y.mz); const res = [];
  for (const p of out) { const q = res[res.length - 1]; if (q && p.mz - q.mz < q.mz / RES * 0.9) { if (p.I > q.I) { const old = q.I; Object.assign(q, p, { mz: (q.mz * old + p.mz * p.I) / (old + p.I), I: old + p.I, sat: q.sat || p.sat }); } else { q.mz = (q.mz * q.I + p.mz * p.I) / (q.I + p.I); q.I += p.I; q.sat ||= p.sat; } } else res.push({ ...p }); }
  return res;
}
/** total or extracted ion chromatogram: [[t, counts]] */
export function tic(f, eic = null, ppm = 20) {
  const out = []; if (!f.ms) return out; const pick = eic && f.ions.map((io) => io.iso.map((p) => Math.abs(p[0] * (1 + f.err * 1e-6) - eic) < eic * ppm * 1e-6));
  for (let i = 0; i <= Math.floor(f.end / SCAN); i++) { let S = eic ? 30 : 5.5e4 * f.eff; const t = i * SCAN; current(f, t).forEach((I, j) => f.ions[j].iso.forEach((p, q) => { if (!pick || pick[j][q]) S += satur(I * p[1]); })); out.push([t, S * (1 + 0.012 * norm(f.id * 911 + i)) + (eic ? 25 * hash(i + f.id) : 0)]); }
  return out;
}
export function dad(f, l) { const o = [], n = Math.floor(f.end * 200), st = f.end > 8 ? 2 : 1; for (let i = 0; i <= n; i += st) o.push([i / 200, uv(f, i / 200, l, i)]); return o; }

/* ---- data analysis ---- */
/** finds peaks in [[t, y]]; valley to valley, straight baseline */
export function integrate(d, { min = 0.7, minW = 0.03 } = {}) {
  const n = d?.length || 0; if (n < 20) return []; const w = Math.max(1, Math.round(0.01 / (d[1][0] - d[0][0]))), y = d.map((_, i) => { let s = 0, k = 0; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) { s += d[j][1]; k++; } return s / k; });
  const top = Math.max(...y), lim = Math.max(min, top * 0.004), out = []; let i = 1;
  const dt = d[1][0] - d[0][0], g = Math.max(2, Math.round(0.03 / dt)), sl = (q) => (y[Math.min(n - 1, q + g)] - y[Math.max(0, q - g)]) / (d[Math.min(n - 1, q + g)][0] - d[Math.max(0, q - g)][0]), th = Math.max(lim * 2.5, 2);
  while (i < n - 2) {
    if (sl(i) < th) { i++; continue; } let a = i; while (a > 0 && y[a - 1] < y[a] && sl(a) > th * 0.15) a--; let p = i; while (p < n - 2 && (y[p + 1] >= y[p] || sl(p) > 0)) p++; for (let q = Math.max(a, p - 2 * g); q <= Math.min(n - 1, p + g); q++) if (y[q] > y[p]) p = q;
    p = Math.min(p, n - 3); let b = p + 1; while (b < n - 2 && (sl(b) < -th * 0.12 || b < p + g)) b++; while (b > p + 1 && y[b - 1] < y[b]) b--;
    const base = (q) => y[a] + (y[b] - y[a]) * (q - a) / (b - a || 1), h = y[p] - base(p); let A = 0; b = Math.min(b, n - 1); for (let q = a; q < b; q++) A += (d[q][1] - base(q) + d[q + 1][1] - base(q + 1)) / 2 * (d[q + 1][0] - d[q][0]) * 60;
    const half = (dir) => { let q = p + dir; while (q > a && q < b && y[q] - base(q) > h / 2) q += dir; q = clamp(q, 0, n - 1); const z = clamp(q - dir, 0, n - 1), u = (y[z] - base(z) - h / 2) / ((y[z] - base(z)) - (y[q] - base(q)) || 1); return d[z][0] + dir * u * dt; };
    const l = half(-1), rr = half(1); if (h > lim && rr - l > minW * 0.5) out.push({ t: d[p][0], h, area: A, w: rr - l, tail: (rr - d[p][0]) / (d[p][0] - l || 1), a, b, ya: y[a], yb: y[b] }); i = Math.max(b, i + 1);
  }
  const S = out.reduce((q, x) => q + x.area, 0); out.forEach((x, j) => { x.pct = 100 * x.area / S; x.rs = j ? 1.18 * (x.t - out[j - 1].t) / (x.w + out[j - 1].w) : null; x.no = j + 1; }); return out;
}
/** look for a formula in a spectrum; adducts = list of keys, returns the best match or null */
export function find(f, formula, adducts, ppm = 10) {
  const g = X.parse(formula); if (!g || !f.ms) return null; const T = tic(f); if (!T.length) return null; const hits = [];
  for (const a of adducts) { const io = X.ion(g, a); if (!io || (io.z > 0) !== (f.pol === "Positive")) continue; const e = tic(f, io.mz, ppm + Math.abs(f.err)); let pk = 0; e.forEach((q, i) => { if (q[1] > e[pk][1]) pk = i; }); const t = e[pk][0], sp = spectrum(f, Math.max(0, t - 0.03), t + 0.03), near = (mz) => sp.filter((p) => Math.abs(p.mz - mz) < mz * ppm * 1e-6).sort((x, y) => y.I - x.I)[0], p0 = near(io.mz); if (!p0 || p0.I < 500 || p0.noise) continue;
    const grp = []; for (const [m, r] of io.iso) { const g = grp.at(-1); if (g && m - g[0] < m / RES * 1.1) { g[0] = (g[0] * g[1] + m * r) / (g[1] + r); g[1] += r; } else grp.push([m, r]); } const iso = grp.slice(0, 4).map(([mz, r]) => { const p = near(mz); return { mz, r, got: p?.mz, gr: p ? p.I / p0.I : 0, I: p?.I || 0, sat: p?.sat }; });
    let dev = 0, wt = 0; iso.slice(1).forEach((q) => { if (q.r * p0.I < 400) return; dev += Math.abs(q.gr - q.r); wt += q.r; }); const err = (p0.mz / io.mz - 1) * 1e6, sIso = wt ? Math.max(0, 1 - 1.6 * dev / wt) : 0.8, sM = Math.exp(-((err / 6) ** 2));
    hits.push({ a, io, mz: p0.mz, I: p0.I, err, sat: p0.sat, iso, t, score: 100 * (0.6 * sM + 0.4 * sIso), eic: e }); }
  if (!hits.length) return null; hits.sort((x, y) => y.I - x.I); const b = hits[0]; return { formula: X.text(g), mass: X.mono(g), hits, best: b, t: b.t, score: b.score, sp: spectrum(f, Math.max(0, b.t - 0.03), b.t + 0.03) };
}
