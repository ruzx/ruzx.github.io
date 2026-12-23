// Virtual lab: room, controls, tasks and the 3D-glasses / VR modes. Stations are described in stations.js.
import * as T from "./three.min.js";
import { STATIONS } from "./stations.js";

const $ = (id) => document.getElementById(id);
const stage = $("stage"), cv = $("vcv");
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("vlab-" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("vlab-" + k, JSON.stringify(v)); } catch { /* private window */ } } };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ renderer and room */
const gl = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
gl.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
gl.shadowMap.enabled = true; gl.shadowMap.autoUpdate = false;
gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1;
gl.xr.enabled = true;
const scene = new T.Scene(); scene.background = new T.Color("#dfe6ea");
const cam = new T.PerspectiveCamera(58, 1, 0.05, 40), rig = new T.Group(); rig.add(cam); scene.add(rig);
{ const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.38; pm.dispose(); }
scene.add(new T.HemisphereLight("#ffffff", "#a8a294", 0.95));
const sun = new T.DirectionalLight("#fff1d6", 1.5); sun.position.set(1.8, 5.5, 3.2); sun.target.position.set(0, 0.6, -1); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 14 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);

const mats = new Map();
function mat(color, o = {}, owner = "") {
  const key = [owner, color, o.metal, o.rough, o.alpha, o.emissive, o.glow, o.id].join();
  if (!mats.has(key)) { const a = o.alpha ?? 1; mats.set(key, new T.MeshStandardMaterial({ color, roughness: o.rough ?? 0.62, metalness: o.metal ?? 0, transparent: a < 1, opacity: a, depthWrite: a >= 1, emissive: o.emissive || "#000000", emissiveIntensity: o.glow ?? 1 })); }
  return mats.get(key);
}
const U = { box: new T.BoxGeometry(1, 1, 1) }, geo = new Map();
const cylGeo = (a, b) => { const k = (a / b).toFixed(3); if (!geo.has(k)) geo.set(k, new T.CylinderGeometry(a / b, 1, 1, 28)); return geo.get(k); };

(function room() {
  const add = (g, m, x, y, z, rx = 0, ry = 0, rec = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.receiveShadow = rec; scene.add(o); return o; };
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#79808a"; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { x.fillStyle = ["#6a717b", "#8a919b", "#a39d8c", "#5f6670"][i % 4]; x.fillRect((i * 73) % 256, (i * 151 + i * i) % 256, 2, 2); }
  const ft = new T.CanvasTexture(c); ft.colorSpace = T.SRGBColorSpace; ft.wrapS = ft.wrapT = 1000; ft.repeat.set(7, 6); ft.anisotropy = 8;
  add(new T.PlaneGeometry(9.4, 7.6), new T.MeshStandardMaterial({ map: ft, roughness: 0.85 }), 0, 0, 0.3, -Math.PI / 2);
  const wall = mat("#eef0ec", { rough: 0.95 }), warm = mat("#e6dcc8", { rough: 0.95 });
  add(new T.PlaneGeometry(9.4, 3), wall, 0, 1.5, -3.3); add(new T.PlaneGeometry(7.6, 3), warm, -4.6, 1.5, 0.3, 0, Math.PI / 2); add(new T.PlaneGeometry(7.6, 3), warm, 4.6, 1.5, 0.3, 0, -Math.PI / 2); add(new T.PlaneGeometry(9.4, 3), wall, 0, 1.5, 4.1, 0, Math.PI);
  add(new T.PlaneGeometry(9.4, 7.6), new T.MeshBasicMaterial({ color: "#eceeec" }), 0, 3, 0.3, Math.PI / 2, 0, false);
  for (const lx of [-2.4, 0, 2.4]) for (const lz of [-1.3, 1.6]) add(new T.PlaneGeometry(1.5, 0.35), new T.MeshBasicMaterial({ color: "#ffffff" }), lx, 2.985, lz, Math.PI / 2, 0, false);
  // window, door and shelves give the room a scale
  const sky = document.createElement("canvas"); sky.width = 8; sky.height = 128; const s = sky.getContext("2d"), gr = s.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#8ec5ee"); gr.addColorStop(0.72, "#dcecf5"); gr.addColorStop(0.74, "#7f9a78"); gr.addColorStop(1, "#5f7d5c"); s.fillStyle = gr; s.fillRect(0, 0, 8, 128);
  const st = new T.CanvasTexture(sky); st.colorSpace = T.SRGBColorSpace;
  for (const wx of [-2.2, 0.2]) { add(new T.PlaneGeometry(1.9, 1.3), new T.MeshBasicMaterial({ map: st }), wx, 1.75, 4.08, 0, Math.PI, false); for (const [w, h, dx, dy] of [[2, 0.06, 0, 0.67], [2, 0.06, 0, -0.67], [0.06, 1.36, -0.97, 0], [0.06, 1.36, 0.97, 0], [0.05, 1.3, 0, 0]]) { const f = add(U.box, mat("#ffffff"), wx + dx, 1.75 + dy, 4.05); f.scale.set(w, h, 0.05); } }
  const door = add(U.box, mat("#b98a55"), 2.9, 1.05, 4.06); door.scale.set(0.95, 2.1, 0.06);
})();

/* ------------------------------------------------------------------ station builder */
const parts = []; // every clickable mesh
const dot = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const k = c.getContext("2d"), g = k.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "#fff"); g.addColorStop(0.45, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,0)"); k.fillStyle = g; k.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
function buildStation(def) {
  const g = new T.Group(); g.position.set(def.at[0], 0, def.at[1]); g.rotation.y = def.at[2]; scene.add(g);
  const st = { def, g, parts: {}, S: def.init(), movers: {}, spins: {}, bubbles: {}, mist: {}, ids: {}, screens: {}, i: 0, done: false };
  let cur = null, into = g;
  const put = (geom, m, x, y, z, rot, o = {}) => {
    const me = new T.Mesh(geom, m); me.position.set(x, y, z); if (rot) me.rotation.set(...rot);
    me.castShadow = !(o.alpha < 1); me.receiveShadow = true; into.add(me);
    if (cur) { me.userData = { st, part: cur }; st.parts[cur].meshes.push(me); parts.push(me); }
    if (o.id) st.ids[o.id] = me; return me;
  };
  const M = (col, o) => mat(col, o, def.id + (cur || ""));
  const holder = (id, fn, x = 0, y = 0, z = 0) => { const h = new T.Group(); h.position.set(x, y, z); into.add(h); const old = into; into = h; fn(); into = old; return h; };
  const b = {
    part(id, name, desc, mover) { cur = id; st.parts[id] = { id, name, desc, meshes: [] }; if (mover && st.movers[mover]) { const from = st.movers[mover].from; if (from !== id) { st.movers[mover].h.traverse((m) => { if (m.isMesh) { m.userData.part = id; st.parts[from].meshes = st.parts[from].meshes.filter((x) => x !== m); m.material = mat("#" + m.material.color.getHexString(), { rough: m.material.roughness }, def.id + id); st.parts[id].meshes.push(m); } }); } } },
    box(w, h, d, col, x, y, z, o = {}) { const s = Math.min(w, h, d); if (s < 0.011) { const m = put(U.box, M(col, o), x, y, z, o.rot, o); m.scale.set(w, h, d); return m; } return put(new T.RoundedBoxGeometry(w, h, d, 2, Math.min(0.009, s * 0.22)), M(col, o), x, y, z, o.rot, o); },
    cyl(r1, r2, h, col, x, y, z, rot, o = {}) { const m = put(cylGeo(r1, r2), M(col, o), x, y, z, rot, o); m.scale.set(r2, h, r2); return m; },
    sphere(r, col, x, y, z, o = {}) { const m = put(geo.get("s") || geo.set("s", new T.SphereGeometry(1, 28, 20)).get("s"), M(col, o), x, y, z, null, o); m.scale.setScalar(r); m.userData.r = r; return m; },
    glass(r, h, x, y, z, col = "#d6ecff") { const m = put(geo.get("g") || geo.set("g", new T.CylinderGeometry(1, 1, 1, 28, 1, true)).get("g"), M(col, { alpha: col === "#d6ecff" ? 0.34 : 0.82, rough: 0.12 }), x, y, z, null, { alpha: 0.3 }); m.material.side = T.DoubleSide; m.scale.set(r, h, r); return m; },
    tube(pts, r, col, o = {}) { return put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 36, r, 8), M(col, { rough: 0.45 }), 0, 0, 0, null, o); },
    move(id, fn) { st.movers[id] = { h: holder(id, fn), to: [0, 0, 0], from: cur }; },
    spin(id, fn, x, y, z) { st.spins[id] = { h: holder(id, fn, x, y, z), v: 0 }; },
    spinner(id, fn, x, y, z) { st.movers[id] = { h: holder(id, fn, x, y, z), rz: 0 }; },
    screen(id, w, h, x, y, z, W, H, rot) { makeScreen(id, w, h, x, y, z, W, H, rot); },
    bigScreen(id, w, h, x, y, z, W, H) { const old = cur; cur = null; b.box(w + 0.03, h + 0.03, 0.02, "#15171c", x, y, z - 0.012); makeScreen(id, w, h, x, y, z, W, H); cur = old; },
    label(s, w, x, y, z) { const c = document.createElement("canvas"); c.width = 384; c.height = 72; const k = c.getContext("2d"); k.fillStyle = "#fffdf5"; k.fillRect(0, 0, 384, 72); k.fillStyle = "#1f2937"; k.font = "600 40px system-ui,Arial"; k.textAlign = "center"; k.fillText(s, 192, 50, 370); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = put(new T.PlaneGeometry(w, w * 72 / 384), new T.MeshBasicMaterial({ map: t }), x, y, z); m.castShadow = false; },
    bench(w) { const old = cur; cur = null; const m = put(U.box, mat("#f4f4f0", { rough: 0.4 }), 0, 0.885, 0); m.scale.set(w, 0.03, 0.78); const e = put(U.box, mat("#b98a55"), 0, 0.86, 0); e.scale.set(w, 0.022, 0.79); for (let i = 0, n = Math.round(w / 0.55); i < n; i++) { const cw = w / n - 0.03, cx = -w / 2 + (i + 0.5) * w / n; const d = put(U.box, mat("#c4955d"), cx, 0.47, -0.04); d.scale.set(cw, 0.74, 0.64); const hn = put(U.box, mat("#eef0f2"), cx, 0.72, 0.29); hn.scale.set(0.12, 0.014, 0.02); } cur = old; },
    hood(w) { const old = cur; cur = null; const s = (a, bb, c, x, y, z, col, o) => { const m = put(U.box, mat(col, o), x, y, z, null, o); m.scale.set(a, bb, c); }; s(w, 1.4, 0.03, 0, 1.6, -0.38, "#e3e6e6"); s(0.05, 1.4, 0.78, -w / 2, 1.6, 0, "#d5dadc"); s(0.05, 1.4, 0.78, w / 2, 1.6, 0, "#d5dadc"); s(w, 0.3, 0.78, 0, 2.42, 0, "#d5dadc"); s(w - 0.1, 0.36, 0.012, 0, 2.1, 0.36, "#d6ecff", { alpha: 0.22, rough: 0.1 }); s(w, 0.03, 0.03, 0, 1.915, 0.36, "#64748b"); cur = old; },
    bubbles(id, x, y, z, r, h) { const n = 26, p = new Float32Array(n * 3), geom = new T.BufferGeometry(); geom.setAttribute("position", new T.Float32BufferAttribute(p, 3)); const o = new T.Points(geom, new T.PointsMaterial({ color: "#ffffff", map: dot, size: 0.007, transparent: true, depthWrite: false })); o.position.set(x, y, z); o.visible = false; g.add(o); st.bubbles[id] = { o, n, r, h, s: [...Array(n)].map((_, i) => [(i * 0.618) % 1, (i * 0.377) % 1, (i * 0.713) % 1]) }; },
    mist(id, x, y, z) { b.bubbles(id, x, y, z, 0.05, -0.22); st.bubbles[id].o.material = new T.PointsMaterial({ color: "#ffffff", map: dot, size: 0.075, transparent: true, opacity: 0.28, depthWrite: false }); },
  };
  function makeScreen(id, w, h, x, y, z, W, H, rot) {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const m = put(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, toneMapped: false }), x, y, z, rot); m.castShadow = false; st.screens[id] = { c, t };
  }
  def.build(b); cur = null;
  // pooled "you are here" ring on the floor, also a click target for walking
  const ring = new T.Mesh(new T.RingGeometry(0.2, 0.27, 40), new T.MeshBasicMaterial({ color: "#7c6cf0", transparent: true, opacity: 0.75 })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.012, 1.05); ring.userData = { walk: st }; g.add(ring); parts.push(ring); st.ring = ring;
  const sign = signMesh(def.name); sign.position.set(0, def.id === "solvent" ? 2.42 : 2.2, def.id === "solvent" ? 0.4 : -0.3); sign.userData = { walk: st }; g.add(sign); parts.push(sign);
  st.view = {
    slide(id, to) { st.movers[id].to = to; }, turn(id, a) { st.movers[id].rz = a; }, spin(id, v) { st.spins[id].v = v; }, bubbles(id, on) { st.bubbles[id].o.visible = on; }, fog(id, on) { st.bubbles[id].o.visible = on; },
    glow(id, k) { const m = st.ids[id].material; m.emissive.copy(m.color); m.emissiveIntensity = k * 1.4; }, scale(id, k) { const m = st.ids[id]; m.scale.set(m.userData.r, m.userData.r * Math.min(1, 0.15 + k * 0.6), m.userData.r); m.position.y = 1.215 - m.userData.r * (0.85 - 0.6 * k); m.visible = k > 0.002; }, show(id, on) { st.ids[id].visible = on; },
  };
  return st;
}
function signMesh(s) {
  const c = document.createElement("canvas"); c.width = 768; c.height = 96; const k = c.getContext("2d"); k.fillStyle = "#1c2340"; k.beginPath(); k.roundRect(0, 0, 768, 96, 26); k.fill(); k.fillStyle = "#fff"; k.font = "650 46px system-ui,Segoe UI,Arial"; k.textAlign = "center"; k.fillText(s, 384, 64, 730);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.Mesh(new T.PlaneGeometry(1.2, 0.15), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
}
const stations = STATIONS.map(buildStation);
const drawScreens = (st) => { for (const id in st.screens) { const s = st.screens[id]; st.def.draw[id](s.c.getContext("2d"), s.c.width, s.c.height, st.S); s.t.needsUpdate = true; } };
stations.forEach((st) => { st.def.tick(st.S, 0, st.view); drawScreens(st); });

/* ------------------------------------------------------------------ hint arrow and highlight */
const arrow = new T.Group(); { const m = new T.MeshBasicMaterial({ color: "#ffb020", depthTest: false, transparent: true }); const a = new T.Mesh(new T.CylinderGeometry(0.032, 0.001, 0.07, 20), m); a.renderOrder = 5; const s = new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 0.06, 12), m); s.position.y = 0.06; s.renderOrder = 5; arrow.add(a, s); arrow.visible = false; scene.add(arrow); }
let hover = null, lit = [];
const V = () => new T.Vector3(), box3 = (st, id) => { const lo = V().setScalar(1e9), hi = V().setScalar(-1e9), p = V(); st.parts[id].meshes.forEach((m) => { if (!m.visible) return; m.geometry.computeBoundingBox?.(); const bb = m.geometry.boundingBox; m.updateWorldMatrix(true, false); for (let i = 0; i < 8; i++) { p.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(m.matrixWorld); lo.min(p); hi.max(p); } }); return { lo, hi }; };
function light(st, ids) {
  lit.forEach(([m, e, k]) => { m.emissive.copy(e); m.emissiveIntensity = k; }); lit = [];
  const seen = new Set();
  ids.forEach((id) => st?.parts[id]?.meshes.forEach((me) => { const m = me.material; if (!m.emissive || seen.has(m)) return; seen.add(m); lit.push([m, m.emissive.clone(), m.emissiveIntensity]); m.emissive.set("#ff9d1e"); m.emissiveIntensity = 0.33; }));
}

/* ------------------------------------------------------------------ tasks */
let active = null, watch = null, note = "", good = true, hints = store.get("hints", true), voice = store.get("voice", false), doneSet = new Set(store.get("done", []));
const step = () => active?.def.steps[active.i];
const say = (t) => { if (!voice || !("speechSynthesis" in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "en-GB"; u.rate = 0.98; speechSynthesis.speak(u); };
function relight() { const s = step(); const ids = []; if (s?.part && hints) ids.push(s.part); if (hover && hover.st === active) ids.push(hover.part); light(active, ids); placeArrow(); wake(); }
function placeArrow() { const s = step(); arrow.visible = !!(s?.part && hints); if (!arrow.visible) return; const { lo, hi } = box3(active, s.part); arrow.position.set((lo.x + hi.x) / 2, hi.y + 0.05, (lo.z + hi.z) / 2); arrow.userData.y = arrow.position.y; }
function enter(st, restart = true) {
  if (restart) { st.S = st.def.init(); st.i = 0; st.done = false; }
  active = st; watch = null; note = ""; good = true; st.def.tick(st.S, 0, st.view); snap(st); drawScreens(st); goTo(st); panel(); relight();
  stage.classList.add("busy"); history.replaceState(null, "", "?s=" + st.def.id); say(`${st.def.name}. ${st.def.goal} ${step().say}`);
}
function leave() { active = null; watch = null; light(null, []); arrow.visible = false; stage.classList.remove("busy"); goHome(); panel(); history.replaceState(null, "", location.pathname); }
function advance() {
  const s = step(); s.act?.(active.S); note = s.why; good = true; active.i++; watch = null;
  if (active.i >= active.def.steps.length) { active.done = true; doneSet.add(active.def.id); store.set("done", [...doneSet]); say(note + " Well done, this station is complete."); }
  else { const n = step(); if (n.watch) watch = { t: 0, d: calm ? 1.2 : n.watch }; say(note + " Next. " + n.say); }
  gl.shadowMap.needsUpdate = true; panel(); relight(); shadowsUntil = performance.now() + 1500;
}
function clickPart(st, id) {
  if (st !== active) { enter(st); return; }
  if (active.done) { tell(st.parts[id].desc, st.parts[id].name); return; }
  const s = step();
  if (s.part && (s.part === id || s.alt?.includes(id))) return advance();
  const p = st.parts[id];
  tell(s.no?.[id] || p.desc + (s.part ? " Not the one we need now, though." : ""), p.name);
}
function tell(t, name) { note = name ? `${name}: ${t}` : t; good = false; say(note); panel(); wake(); }
function choose(k) { const o = step().options[k]; if (!o) return; if (o[1]) advance(); else tell(o[2]); }

/* ------------------------------------------------------------------ HTML panel (also the keyboard and screen-reader way through) */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const order = (n, seed) => [...Array(n).keys()].sort((a, b) => Math.sin((a + 1) * 12.9 + seed) - Math.sin((b + 1) * 12.9 + seed));
function panel() {
  const el = $("task"); drawBoard();
  if (!active) {
    el.innerHTML = `<h2>Choose a station</h2><p class="muted">Click a sign in the room, or pick one here. Nothing can break, and wrong moves only explain themselves.</p><div class="stlist">${stations.map((s, i) => `<button class="stbtn" data-s="${i}"><span class="num">${doneSet.has(s.def.id) ? "✓" : i + 1}</span><span><b>${esc(s.def.name)}</b><small>${esc(s.def.kicker)} · ${s.def.minutes} min${doneSet.has(s.def.id) ? " · completed" : ""}</small></span></button>`).join("")}</div>`;
    return;
  }
  const d = active.def, n = d.steps.length, s = step();
  let h = `<button class="back" data-back>← All stations</button><h2>${esc(d.name)}</h2><div class="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${active.i}"><i style="width:${100 * active.i / n}%"></i></div>`;
  if (note) h += `<p class="note ${good ? "ok" : "try"}"><b>${good ? "✓ Right." : "↻ Look again."}</b> ${esc(note)}</p>`; else h += `<p class="muted">${esc(d.goal)}</p>`;
  if (active.done) h += `<p class="now">Station complete.</p><div class="row"><button class="btn" data-next>Next station →</button><button class="btn ghost" data-again>Do it again</button></div><p class="muted" style="margin-top:14px">Go deeper: ${d.more.map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join(" · ")}</p>`;
  else {
    h += `<p class="now"><span class="cnt">${active.i + 1} of ${n}</span>${esc(s.say)}</p>`;
    if (s.options) h += `<div class="opts1">${order(s.options.length, active.i + d.id.length).map((k) => `<button class="opt" data-o="${k}">${esc(s.options[k][0])}</button>`).join("")}</div>`;
    if (s.watch) h += `<div class="bar run"><i id="wp"></i></div><button class="btn ghost" data-skip>Skip the wait</button>`;
    if (s.part) h += `<details class="plist"${matchMedia("(pointer:coarse)").matches ? "" : ""}><summary>Choose from a list instead</summary><div>${Object.values(active.parts).filter((p) => p.meshes.length).map((p) => `<button data-p="${p.id}">${esc(p.name)}</button>`).join("")}</div></details>`;
  }
  const open = el.querySelector(".plist")?.open, f = document.activeElement?.closest?.("#task") && true;
  el.innerHTML = h; if (open && el.querySelector(".plist")) el.querySelector(".plist").open = true;
  if (f) (el.querySelector(".opt,.plist summary,.btn") || el).focus({ preventScroll: true });
}
$("task").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.s) enter(stations[d.s]); else if ("back" in d) leave(); else if (d.o) choose(+d.o); else if ("skip" in d) finishWatch(); else if (d.p) clickPart(active, d.p);
  else if ("again" in d) enter(active); else if ("next" in d) enter(stations[(stations.indexOf(active) + 1) % stations.length]);
});
function finishWatch() { const s = step(); if (!s?.watch) return; s.run?.(active.S, 1); drawScreens(active); advance(); }

/* ------------------------------------------------------------------ the same panel as a board inside the 3D room (for glasses and headsets) */
const BW = 1000, BH = 760, bc = document.createElement("canvas"); bc.width = BW; bc.height = BH;
const bt = new T.CanvasTexture(bc); bt.colorSpace = T.SRGBColorSpace; bt.anisotropy = 8;
const board = new T.Mesh(new T.PlaneGeometry(0.92, 0.7), new T.MeshBasicMaterial({ map: bt, transparent: true, toneMapped: false })); board.userData = { board: true }; board.visible = false; scene.add(board); parts.push(board);
let zones = [];
function wrap(k, s, x, y, w, lh) { let line = ""; for (const word of s.split(" ")) { if (k.measureText(line + word).width > w && line) { k.fillText(line.trim(), x, y); y += lh; line = ""; } line += word + " "; } k.fillText(line.trim(), x, y); return y + lh; }
function drawBoard() {
  if (!board.visible) return; const k = bc.getContext("2d"); zones = []; k.clearRect(0, 0, BW, BH); k.fillStyle = "rgba(17,23,43,.96)"; k.beginPath(); k.roundRect(0, 0, BW, BH, 36); k.fill(); k.textAlign = "left";
  const F = (w, z, c) => { k.font = `${w} ${z}px system-ui,Segoe UI,Arial`; k.fillStyle = c; }; let y = 70;
  const button = (t, act) => { k.font = "600 30px system-ui,Segoe UI,Arial"; const lines = k.measureText(t).width > BW - 150 ? 2 : 1, h = 34 + 38 * lines; k.fillStyle = "#2b3560"; k.beginPath(); k.roundRect(44, y, BW - 88, h, 18); k.fill(); k.fillStyle = "#fff"; wrap(k, t, 72, y + 46, BW - 150, 38); zones.push([44, y, BW - 88, h, act]); y += h + 14; };
  if (!active) { F(700, 44, "#fff"); k.fillText("Choose a station", 48, y); y += 34; stations.forEach((s, i) => button(`${doneSet.has(s.def.id) ? "✓" : i + 1}  ${s.def.name}`, () => enter(s))); }
  else {
    const s = step(); F(700, 38, "#c7c9ff"); k.fillText(active.def.name, 48, y, BW - 96); y += 56;
    if (note) { F(500, 28, good ? "#9be7c4" : "#ffd08a"); y = wrap(k, (good ? "✓ " : "↻ ") + note, 48, y, BW - 96, 37) + 14; }
    if (active.done) { F(700, 38, "#fff"); k.fillText("Station complete.", 48, y + 10); y += 44; button("Next station", () => enter(stations[(stations.indexOf(active) + 1) % stations.length])); button("All stations", leave); }
    else { F(650, 34, "#ffffff"); y = wrap(k, s.say, 48, y + 6, BW - 96, 44) + 8; if (s.options) order(s.options.length, active.i + active.def.id.length).forEach((o) => button(s.options[o][0], () => choose(o))); else if (s.part) { F(500, 26, "#94a3c8"); k.fillText("Point at the right part and select it.", 48, y + 10); } }
  }
  bt.needsUpdate = true;
}
function placeBoard() { // beside the student's line of sight, turned towards the student
  if (!board.visible) return; const p = active ? active.g.localToWorld(V().set(active.def.id === "hplc" ? 1.28 : active.def.id === "qtof" ? -1.02 : active.def.id === "solvent" ? -0.98 : 0.98, 1.62, 0.32)) : V().set(0, 1.55, 0.6);
  board.position.copy(p); const e = V(); (xrOn() ? rig : cam).getWorldPosition(e); if (xrOn()) e.y = 1.6; board.lookAt(e.x, board.position.y - (board.position.y - e.y) * 0.4, e.z); drawBoard();
}

/* ------------------------------------------------------------------ moving around */
const pose = { x: 0, y: 1.62, z: 3.0, yaw: 0, pitch: -0.06, fov: 58 }, want = { ...pose };
const HOME = { x: 0, y: 1.62, z: 3.0, yaw: 0, pitch: -0.07, fov: 62 };
const xrOn = () => gl.xr.isPresenting;
const wide = () => cv.clientWidth / cv.clientHeight;
function goTo(st) {
  const w = st.def.width, narrow = wide() < 1, d = narrow ? 1.55 : 1.18, p = st.g.localToWorld(V().set(0, 0, d));
  Object.assign(want, { x: p.x, y: 1.5, z: p.z, yaw: st.def.at[2], pitch: st.def.id === "solvent" || st.def.id === "vacuum" ? -0.13 : st.def.id === "potential" ? -0.24 : -0.27, fov: narrow ? 70 : st.def.fov || 55 }); nearest(); if (xrOn()) placeRig();
}
function goHome() { Object.assign(want, HOME, { fov: wide() < 1 ? 78 : 62 }); nearest(); if (xrOn()) placeRig(); }
function nearest() { while (want.yaw - pose.yaw > Math.PI) want.yaw -= 2 * Math.PI; while (want.yaw - pose.yaw < -Math.PI) want.yaw += 2 * Math.PI; if (calm) Object.assign(pose, want); wake(); }
function placeRig() { rig.position.set(want.x, 0, want.z); rig.rotation.set(0, want.yaw, 0); placeBoard(); }

const ray = new T.Raycaster(), ptr = new T.Vector2();
function hit() {
  const solid = ray.intersectObjects(parts, false).filter((h) => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; });
  const h = solid[0]; if (!h) return null; const u = h.object.userData;
  if (u.board) { const x = h.uv.x * BW, y = (1 - h.uv.y) * BH, z = zones.find((q) => x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]); return { board: true, act: z?.[4], point: h.point }; }
  return u.walk ? { walk: u.walk, point: h.point } : { st: u.st, part: u.part, point: h.point };
}
function act(h) { if (!h) return; if (h.board) h.act?.(); else if (h.walk) { if (h.walk !== active) enter(h.walk); } else clickPart(h.st, h.part); }
function at(e) { const r = cv.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width; if (mode === "sbs") x = (x * 2) % 1; ptr.set(x * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ptr, cam); return hit(); }
let drag = null;
cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, yaw: want.yaw, pitch: want.pitch, far: 0 }; wake(); });
cv.addEventListener("pointermove", (e) => {
  if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); if (drag.far > 6) { const k = want.fov / 58 * 0.0034; want.yaw = pose.yaw = drag.yaw + dx * k; want.pitch = pose.pitch = T.MathUtils.clamp(drag.pitch + dy * k, -1.1, 0.8); wake(); } return; }
  if (e.pointerType === "touch") return; const h = at(e); setHover(h); const t = $("vtip"); const name = h?.part ? h.st.parts[h.part].name : h?.walk && h.walk !== active ? "Go to: " + h.walk.def.name : ""; cv.style.cursor = name || h?.act ? "pointer" : "grab"; t.textContent = name; t.hidden = !name; const r = stage.getBoundingClientRect(); t.style.transform = `translate(${Math.min(e.clientX - r.left + 14, r.width - 220)}px,${e.clientY - r.top - 38}px)`;
});
cv.addEventListener("pointerup", (e) => { const d = drag; drag = null; if (d && d.far <= 6) act(at(e)); wake(); });
cv.addEventListener("pointercancel", () => { drag = null; });
cv.addEventListener("pointerleave", () => { $("vtip").hidden = true; setHover(null); });
cv.addEventListener("wheel", (e) => { if (!active && !e.ctrlKey && !stage.classList.contains("full")) return; e.preventDefault(); want.fov = T.MathUtils.clamp(want.fov * (e.deltaY > 0 ? 1.08 : 0.925), 18, 80); wake(); }, { passive: false });
function setHover(h) { const n = h?.part ? h : null; if (n?.part === hover?.part && n?.st === hover?.st) return; hover = n; relight(); }
const keys = new Set();
cv.addEventListener("keydown", (e) => { const k = e.key.toLowerCase(); if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "q", "e"].includes(k)) { keys.add(k); e.preventDefault(); wake(); } if (k === "+" || k === "=") want.fov = Math.max(18, want.fov * 0.9); if (k === "-") want.fov = Math.min(80, want.fov * 1.1); if (k === "escape" && active) leave(); if (/^[1-6]$/.test(k)) enter(stations[k - 1]); wake(); });
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase())); cv.addEventListener("blur", () => keys.clear());
function walk(dt) {
  if (!keys.size) return; const f = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0), r = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0), t = (keys.has("arrowleft") || keys.has("q") ? 1 : 0) - (keys.has("arrowright") || keys.has("e") ? 1 : 0);
  want.yaw = pose.yaw += t * dt * 1.6; const s = dt * 1.7, sx = -Math.sin(pose.yaw), cz = -Math.cos(pose.yaw);
  want.x = pose.x = T.MathUtils.clamp(pose.x + (sx * f - cz * r) * s, -3.3, 3.3); want.z = pose.z = T.MathUtils.clamp(pose.z + (cz * f + sx * r) * s, -2.1, 3.7);
}

/* ------------------------------------------------------------------ 3D glasses, phone viewer, headset */
let mode = "off", ana = null, ster = null, tilt = null, dwell = null;
function setMode(m) {
  mode = m; $("glasses").value = m; if (m === "ana" && !ana) { ana = new T.AnaglyphEffect(gl); } if (m === "sbs" && !ster) { ster = new T.StereoEffect(gl); ster.setEyeSeparation(0.064); }
  board.visible = m === "sbs" || xrOn(); stage.classList.toggle("sbs", m === "sbs"); $("gnote").textContent = { off: "", ana: "Red filter over the left eye, cyan over the right.", sbs: "Look at a part for a moment to select it. The task board is beside the instrument." }[m]; $("gnote").hidden = m === "off";
  if (m === "sbs") phone(); else { tilt = null; }
  const touch = matchMedia("(pointer:coarse)").matches; stage.classList.toggle("phone", m === "sbs" && touch); if (m === "sbs" && touch) stage.requestFullscreen?.().then(() => screen.orientation?.lock?.("landscape").catch(() => {})).catch(() => {}); else if (document.fullscreenElement === stage) document.exitFullscreen();
  last = [0, 0]; resize(); placeBoard(); panel(); wake();
}
async function phone() { // the phone's motion sensors turn the head
  try { if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission) { if (await DeviceOrientationEvent.requestPermission() !== "granted") return; } } catch { return; }
  addEventListener("deviceorientation", (e) => { if (mode === "sbs" && e.alpha != null) { tilt = { a: e.alpha, b: e.beta, g: e.gamma, o: (screen.orientation?.angle ?? window.orientation ?? 0) }; if (tilt0 == null) tilt0 = headYaw(tilt); wake(); } });
}
let tilt0 = null; const RAD = Math.PI / 180, ZEE = new T.Vector3(0, 0, 1), QFIX = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);
function headQ(t, q = new T.Quaternion()) { q.setFromEuler(new T.Euler(t.b * RAD, t.a * RAD, -t.g * RAD, "YXZ")); q.multiply(QFIX); return q.multiply(new T.Quaternion().setFromAxisAngle(ZEE, -t.o * RAD)); }
function headYaw(t) { const v = V().set(0, 0, -1).applyQuaternion(headQ(t)); return Math.atan2(-v.x, -v.z); }
$("quit").onclick = () => setMode("off"); document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && mode === "sbs" && stage.classList.contains("phone")) setMode("off"); });
$("glasses").addEventListener("change", (e) => { tilt0 = null; setMode(e.target.value); });

const beams = [];
async function setupXR() {
  if (!navigator.xr) return; let ok = false; try { ok = await navigator.xr.isSessionSupported("immersive-vr"); } catch { /* blocked */ } if (!ok) return;
  const b = $("vr"); b.hidden = false; $("novr").hidden = true;
  b.onclick = async () => {
    if (gl.xr.getSession()) return gl.xr.getSession().end();
    const s = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "bounded-floor"] }); if (mode !== "off") setMode("off"); gl.xr.setReferenceSpaceType("local-floor"); await gl.xr.setSession(s);
    cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); board.visible = true; placeRig(); b.textContent = "Leave VR";
    s.addEventListener("end", () => { rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); board.visible = mode === "sbs"; b.textContent = "Enter VR headset"; last = [0, 0]; resize(); wake(); });
  };
  for (const i of [0, 1]) { const c = gl.xr.getController(i), l = new T.Line(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 0, 0, -3], 3)), new T.LineBasicMaterial({ color: "#ffb020" })); c.add(l); rig.add(c); beams.push(c); c.addEventListener("select", () => { aim(c); act(hit()); }); }
}
const mt = new T.Matrix4(); function aim(c) { mt.identity().extractRotation(c.matrixWorld); ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(mt); }
setupXR();

/* ------------------------------------------------------------------ loop: draws only when something changes */
let last = [0, 0], awake = 0, shadowsUntil = 1e3, prev = 0, seen = true, screenT = 0;
const wake = (ms = 700) => { awake = Math.max(awake, performance.now() + ms); };
function resize() { const w = stage.clientWidth, h = cv.clientHeight || 1, W = cv.clientWidth || w; if (last[0] === W && last[1] === h) return; last = [W, h]; if (xrOn()) return; gl.setSize(W, h, false); ana?.setSize && mode === "ana" && setAna(W, h); ster && mode === "sbs" && setSter(W, h); cam.aspect = W / h; cam.updateProjectionMatrix(); wake(); }
const keepCss = (fn) => { const s = cv.getAttribute("style"); fn(); s == null ? cv.removeAttribute("style") : cv.setAttribute("style", s); };
const setAna = (w, h) => keepCss(() => ana.setSize(w, h)), setSter = (w, h) => keepCss(() => ster.setSize(w, h));
new ResizeObserver(() => { last = [0, 0]; resize(); if (active) goTo(active); else goHome(); }).observe(cv);
new IntersectionObserver((e) => { seen = e[0].isIntersecting; wake(); }).observe(cv);
document.addEventListener("visibilitychange", () => wake());
const snap = (st) => { for (const k in st.movers) { const m = st.movers[k]; if (m.to) m.h.position.set(...m.to); else m.h.rotation.z = m.rz; } gl.shadowMap.needsUpdate = true; };
function animate(st, dt, t) {
  let moving = false;
  for (const k in st.movers) { const m = st.movers[k]; if (m.to) { const p = m.h.position, q = m.to, d = Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]); if (d > 1e-3) { const f = Math.min(1, dt * 5); p.set(p.x + (q[0] - p.x) * f, p.y + (q[1] - p.y) * f, p.z + (q[2] - p.z) * f); moving = true; } } else if (Math.abs(m.h.rotation.z - m.rz) > 1e-3) { m.h.rotation.z += (m.rz - m.h.rotation.z) * Math.min(1, dt * 7); moving = true; } }
  for (const k in st.spins) if (st.spins[k].v) { st.spins[k].h.rotation.y += st.spins[k].v * dt; moving = true; }
  for (const k in st.bubbles) { const b = st.bubbles[k]; if (!b.o.visible) continue; moving = true; const a = b.o.geometry.attributes.position; b.s.forEach(([u, v, w], i) => { const y = (u + t * (0.25 + 0.3 * w)) % 1; a.setXYZ(i, (v - 0.5) * b.r * (b.h < 0 ? 1 + 3 * y : 1), y * b.h, (w - 0.5) * b.r * 2.4 * (b.h < 0 ? 1 + 1.5 * y : 1)); }); a.needsUpdate = true; }
  return moving;
}
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000 || 0.016); prev = now;
  if (!xrOn()) { if (document.hidden || !seen) return; if (now > awake && !watch) return; }
  walk(dt); if (keys.size) wake();
  let diff = 0; const f = Math.min(1, dt * 5.5); for (const k in pose) { const d = want[k] - pose[k]; diff += Math.abs(d); pose[k] += d * f; } if (diff > 0.002) wake(200);
  if (active) {
    if (watch) { watch.t += dt; const p = Math.min(1, watch.t / watch.d); step().run?.(active.S, p); const w = $("wp"); if (w) w.style.width = p * 100 + "%"; if (p >= 1) finishWatch(); }
    const p0 = active.S.p; active.def.tick(active.S, dt, active.view); if (animate(active, dt, now / 1000)) wake(300); if (p0 !== active.S.p) wake(300);
    if (now - screenT > (watch ? 60 : 200)) { screenT = now; drawScreens(active); }
    if (arrow.visible) { arrow.position.y = arrow.userData.y + (calm ? 0 : 0.014 * Math.sin(now / 260)); if (!calm) wake(100); }
  }
  if (now < shadowsUntil) gl.shadowMap.needsUpdate = true;
  if (xrOn()) { let h = null; for (const c of beams) { aim(c); h = h || hit(); } setHover(h); gl.render(scene, cam); return; }
  cam.position.set(pose.x, pose.y, pose.z); cam.rotation.set(pose.pitch, pose.yaw, 0, "YXZ");
  if (tilt) { cam.quaternion.copy(headQ(tilt)); cam.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V().set(0, 1, 0), pose.yaw - tilt0)); wake(100); }
  const fv = mode === "sbs" ? 72 : pose.fov; if (cam.fov !== fv) { cam.fov = fv; cam.updateProjectionMatrix(); }
  if (mode === "sbs") { ray.setFromCamera(ptr.set(0, 0), cam); const h = hit(), id = h && (h.part || h.walk?.def.id || (h.act && "b" + zones.findIndex((z) => z[4] === h.act))); setHover(h); if (id && dwell?.id === id) { dwell.t += dt; $("ret").style.setProperty("--p", Math.min(1, dwell.t / 1.4)); if (dwell.t > 1.4) { dwell = { id, t: -1.2 }; act(h); } } else { dwell = id ? { id, t: 0 } : null; $("ret").style.setProperty("--p", 0); } wake(100); ster.render(scene, cam); }
  else if (mode === "ana") { ana.eyeSep = 0.022; ana.planeDistance = active ? 1.35 : 4.5; ana.render(scene, cam); } else gl.render(scene, cam);
}
resize(); goHome(); Object.assign(pose, want); panel(); gl.setAnimationLoop(frame); wake(2500); shadowsUntil = performance.now() + 1500;

/* ------------------------------------------------------------------ toolbar */
$("hints").checked = hints; $("hints").onchange = (e) => { hints = e.target.checked; store.set("hints", hints); relight(); };
$("voice").checked = voice; $("voice").onchange = (e) => { voice = e.target.checked; store.set("voice", voice); if (voice) say(active ? (note ? note + " " : "") + (step()?.say || "") : "Choose a station."); else window.speechSynthesis?.cancel(); };
if (!("speechSynthesis" in window)) $("voice").closest("label").hidden = true;
$("full").onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (stage.parentElement.requestFullscreen) stage.parentElement.requestFullscreen(); };
if (!document.fullscreenEnabled) $("full").hidden = true;
addEventListener("pagehide", () => window.speechSynthesis?.cancel());
const q = new URLSearchParams(location.search).get("s"), first = stations.find((s) => s.def.id === q); if (first) { enter(first); Object.assign(pose, want); }
$("loading").remove();
window.reportContext = () => `Virtual lab: ${active ? active.def.name + ", step " + (active.i + 1) : "overview"}, glasses ${mode}`;
window.VLAB = { stations, enter, leave, clickPart, choose, finishWatch, setMode, get active() { return active; }, step, pose, want, gl, cam, box3, wake };
