// The six stations of the virtual lab: how each one looks (build), what its screens show (draw) and what the student does (steps).
// Step kinds:  part: click that part · options: pick an answer · watch: a time-lapse of so many seconds
//   say = the task · why = shown after it is done · act = change the simulation state S · no = { partId: "why not yet" }
const F = 96485;
const fmtT = (s) => `${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, "0")} min`;
const g = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---- small drawing helpers for the instrument screens ---- */
function screen(c, W, H, bg = "#0b1220") { c.fillStyle = bg; c.fillRect(0, 0, W, H); }
function txt(c, s, x, y, size, col = "#e8eefc", al = "left", w = 600) { c.fillStyle = col; c.font = `${w} ${size}px system-ui,Segoe UI,Arial,sans-serif`; c.textAlign = al; c.fillText(s, x, y); }
function plot(c, x, y, w, h, f, col, n = 300, upto = 1) { c.strokeStyle = col; c.lineWidth = 4; c.lineJoin = "round"; c.beginPath(); for (let i = 0; i <= n * upto; i++) { const u = i / n; const X = x + u * w, Y = y + h - f(u) * h; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); }
function axes(c, x, y, w, h, lx, ly, col = "#64748b") { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h); c.lineTo(x + w, y + h); c.stroke(); txt(c, lx, x + w, y + h + 30, 22, "#94a3b8", "right", 500); txt(c, ly, x + 8, y - 8, 22, "#94a3b8", "left", 500); }

const CHROM = (u) => 0.03 + 0.05 * g(u, 0.075, 0.006) + 0.34 * g(u, 0.25, 0.011) + 0.78 * g(u, 0.46, 0.012) + 0.12 * g(u, 0.6, 0.012);

export const STATIONS = [
  /* ------------------------------------------------------------------ 1 */
  {
    id: "current", fov: 50, name: "Constant-current electrolysis", kicker: "Power supply + undivided cell", minutes: 5,
    goal: "Oxidise 0.50 mmol of substrate in an undivided cell at 10 mA, and know exactly when to stop.",
    at: [-4.05, -1.15, Math.PI / 2], width: 1.9, more: [["Electrosynthesis planner", "electrochem.html"], ["Electrosynthesis cell in 3D", "instruments.html?i=esynth"]],
    init: () => ({ on: false, stir: false, red: false, black: false, t: 0, V: 0, set: false }),
    build(b) {
      b.bench(1.9);
      b.part("psu", "DC power supply", "Four independent outputs. In constant-current (CC) mode it holds the current and lets the voltage float.");
      b.box(0.42, 0.17, 0.32, "#e6e3da", -0.5, 0.985, -0.05); b.box(0.38, 0.012, 0.3, "#cfcbc0", -0.5, 1.076, -0.05);
      b.screen("psu", 0.25, 0.1, -0.56, 1.0, 0.112, 640, 256);
      b.part("dial", "Set dial", "Sets the voltage limit and the current of the chosen output.");
      b.cyl(0.024, 0.024, 0.03, "#f3f1ea", -0.345, 1.0, 0.125, [Math.PI / 2, 0, 0]);
      b.part("output", "Output on/off", "Connects the output terminals. The set values do nothing until you press it.");
      b.cyl(0.013, 0.013, 0.014, "#f472a0", -0.405, 0.945, 0.115, [Math.PI / 2, 0, 0], { id: "led" });
      b.part("black", "Black lead (−)", "Goes to the cathode, where electrons enter the solution: reduction.");
      b.cyl(0.011, 0.011, 0.04, "#1f2937", -0.62, 0.925, 0.13, [Math.PI / 2, 0, 0]);
      b.tube([[-0.62, 0.925, 0.15], [-0.6, 0.915, 0.26], [-0.2, 0.912, 0.27], [0.1, 0.915, 0.2]], 0.006, "#1f2937");
      b.tube([[0.1, 0.918, 0.2], [0.24, 0.93, 0.18], [0.4, 1.06, 0.07], [0.315, 1.215, -0.05]], 0.006, "#1f2937", { id: "wireB" });
      b.move("clipB", () => { b.box(0.02, 0.05, 0.02, "#1f2937", 0.1, 0.925, 0.2); });
      b.part("red", "Red lead (+)", "Goes to the anode, where the substrate loses electrons: oxidation.");
      b.cyl(0.011, 0.011, 0.04, "#dc2626", -0.56, 0.925, 0.13, [Math.PI / 2, 0, 0]);
      b.tube([[-0.56, 0.925, 0.15], [-0.52, 0.915, 0.31], [-0.1, 0.912, 0.33], [0.02, 0.915, 0.27]], 0.006, "#dc2626");
      b.tube([[0.02, 0.918, 0.27], [0.12, 0.94, 0.24], [0.19, 1.1, 0.08], [0.285, 1.215, -0.05]], 0.006, "#dc2626", { id: "wireR" });
      b.move("clipR", () => { b.box(0.02, 0.05, 0.02, "#dc2626", 0.02, 0.925, 0.27); });
      b.part("stirrer", "Magnetic stirrer", "Brings fresh substrate to the electrodes. Without stirring the voltage climbs and side reactions start.");
      b.box(0.2, 0.06, 0.24, "#374151", 0.3, 0.93, -0.02); b.cyl(0.085, 0.085, 0.012, "#111827", 0.3, 0.966, -0.05); b.cyl(0.014, 0.014, 0.02, "#e5e7eb", 0.3, 0.93, 0.108, [Math.PI / 2, 0, 0]);
      b.part("cell", "Undivided cell", "Substrate, solvent and supporting electrolyte in one vial with two electrodes. The electrolyte carries the current.");
      b.glass(0.045, 0.15, 0.3, 1.05, -0.05); b.cyl(0.042, 0.042, 0.095, "#f3c969", 0.3, 1.024, -0.05, null, { alpha: 0.55, id: "liquid" });
      b.cyl(0.05, 0.05, 0.03, "#334155", 0.3, 1.14, -0.05);
      b.spin("bar", () => b.cyl(0.005, 0.005, 0.035, "#ffffff", 0, 0, 0, [0, 0, Math.PI / 2]), 0.3, 0.982, -0.05);
      b.part("anode", "Anode (graphite)", "Oxidation happens here. Connect it to plus.");
      b.box(0.006, 0.12, 0.03, "#2b2f38", 0.285, 1.07, -0.05); b.cyl(0.004, 0.004, 0.05, "#c9ccd3", 0.285, 1.18, -0.05);
      b.part("cathode", "Cathode (nickel)", "Reduction happens here. In many oxidations it simply makes hydrogen gas.");
      b.box(0.006, 0.12, 0.03, "#c9ccd3", 0.315, 1.07, -0.05, { metal: 0.8 }); b.cyl(0.004, 0.004, 0.05, "#c9ccd3", 0.315, 1.18, -0.05);
      b.bubbles("h2", 0.322, 0.99, -0.05, 0.012, 0.075);
      b.part("laptop", "Laptop with data logging", "Records voltage and current, so you can see afterwards what happened overnight.");
      b.box(0.32, 0.015, 0.22, "#22262e", 0.68, 0.908, 0.02); b.box(0.32, 0.21, 0.012, "#22262e", 0.68, 1.02, -0.1, { rot: [-0.18, 0, 0] });
      b.screen("log", 0.29, 0.175, 0.68, 1.021, -0.0925, 640, 384, [-0.18, 0, 0]);
    },
    tick(S, dt, v) { v.spin("bar", S.stir ? 14 : 0); v.bubbles("h2", S.on); v.show("wireR", S.red); v.show("wireB", S.black); v.glow("led", S.on ? 1 : 0); v.slide("clipR", S.red ? [0.265, 0.27, -0.32] : [0, 0, 0]); v.slide("clipB", S.black ? [0.215, 0.27, -0.25] : [0, 0, 0]); },
    draw: {
      psu(c, W, H, S) {
        screen(c, W, H, "#05080f");
        [["1", "#c98a3a"], ["2", "#35a853"], ["3", "#3b82f6"], ["4", "#8b5cf6"]].forEach(([n, col], i) => {
          const x = i * W / 4; c.fillStyle = col; c.fillRect(x + 4, 6, 34, 34); txt(c, n, x + 21, 32, 26, "#fff", "center", 700); c.fillRect(x + 4, 42, W / 4 - 8, 4);
          const live = i === 0 && S.on;
          txt(c, live ? "CC" : "SET", x + 48, 33, 24, "#cfe3ff");
          txt(c, i || !S.set ? (i ? "0.000 V" : "0.000 V") : live ? S.V.toFixed(3) + " V" : "35.000 V", x + W / 4 - 12, 98, 30, live ? "#9df06b" : "#7fb2ff", "right", 700);
          txt(c, i || !S.set ? "0.0000 A" : "0.0100 A", x + W / 4 - 12, 142, 30, live ? "#9df06b" : "#7fb2ff", "right", 700);
          if (live) { txt(c, "limit 35 V", x + 14, 186, 21, "#cbd5e1", "left", 500); txt(c, (S.V * 0.01).toFixed(3) + " W", x + 14, 220, 21, "#9df06b", "left", 500); }
        });
      },
      log(c, W, H, S) {
        screen(c, W, H); txt(c, "Output 1 · voltage", 24, 38, 26); axes(c, 60, 70, W - 100, H - 140, "time", "V");
        const T = 12061, up = Math.min(1, S.t / T); if (up > 0) plot(c, 60, 70, W - 100, H - 140, (u) => (4.4 + 0.4 * (1 - Math.exp(-u * 12)) + 1.1 * u ** 3) / 8, "#f87171", 300, up);
        txt(c, `${fmtT(S.t)}   ·   ${(S.t * 0.01).toFixed(1)} C   ·   ${(S.t * 0.01 / F / 0.5e-3).toFixed(2)} F/mol`, 60, H - 14, 24, "#9df06b");
      },
    },
    steps: [
      { options: [["3 h 21 min", 1], ["1 h 20 min", 0, "That is 1 F/mol: one electron per molecule. A two-electron oxidation needs at least 2, and we chose 2.5."], ["33 h", 0, "Check the units: 0.50 mmol is 0.0005 mol, and 10 mA is 0.010 A."]],
        say: "The oxidation takes 2 electrons per molecule. You plan 2.5 F/mol for 0.50 mmol, at 10 mA. How long will it run?",
        why: "Q = n · (F/mol) · F = 0.0005 × 2.5 × 96 485 = 120.6 C, and t = Q / I = 120.6 / 0.010 ≈ 12 060 s, so 3 h 21 min. The extra 0.5 F/mol allows for losses." },
      { part: "stirrer", say: "Fresh substrate must keep reaching the electrodes. Start what makes that happen.", why: "Stirring first: the current is only as good as the supply of substrate to the surface.", act: (S) => { S.stir = true; }, no: { output: "Not yet. Nothing is connected or stirred." } },
      { part: "red", say: "We want to oxidise the substrate at the graphite electrode. Connect the lead that belongs there.", why: "In electrolysis the anode is connected to plus: the supply pulls electrons out of it.", act: (S) => { S.red = true; }, no: { black: "Black is minus. It would make graphite the cathode, and your substrate would meet a reducing surface." } },
      { part: "black", say: "Now complete the circuit at the other electrode.", why: "Plus to the anode, minus to the cathode. At the nickel cathode protons will be reduced to H₂.", act: (S) => { S.black = true; } },
      { options: [["10 mA with a 35 V limit", 1], ["10 mA with a 2 V limit", 0, "This cell needs almost 5 V. The supply would stop at 2 V, switch to constant voltage, and the current would fall far below 10 mA."], ["35 V, and as much current as it gives", 0, "Then the current is not controlled at all: heat, side reactions and an unknown charge."]],
        say: "Set the output. In constant-current mode you choose the current, and the voltage is only a ceiling. What do you set?",
        why: "The supply gives only the voltage the cell needs. But if a clip falls off, the voltage jumps to the limit, so never touch the clips while the output is on.", act: (S) => { S.set = true; } },
      { part: "output", say: "Everything is connected and set. Switch the output on.", why: "The display shows CC and about 4.8 V: the supply is holding the current, and the cell decides the voltage.", act: (S) => { S.on = true; S.V = 4.8; }, no: { dial: "The values are already set. The terminals are still off, though." } },
      { watch: 7, say: "Time-lapse: 3 h 21 min of electrolysis. Watch the bubbles, the charge and the voltage on the laptop.", why: "The voltage crept up near the end: less substrate is left, so the cell has to push harder.", run: (S, p) => { S.t = 12061 * p; S.V = 4.4 + 0.4 * (1 - Math.exp(-p * 12)) + 1.1 * p ** 3; } },
      { options: [["A loose clip or a coated electrode", 1], ["The reaction is finished", 0, "At the end the voltage rises gently and settles at the next reaction in the pot, often the solvent. A jump to the limit means the current has no path."], ["The supply is in constant-voltage mode because all is well", 0, "It does switch to CV, but only because it cannot reach 10 mA any more. That is a warning sign."]],
        say: "What if the display had jumped to 35 V with almost no current?", why: "Exactly: no path for the current. Switch the output off, then look at the clips, the electrode surface and the electrolyte." },
      { part: "output", say: "2.5 F/mol have passed. Make the cell safe before you take it apart.", why: "Output off first, then the clips. Vent the hydrogen in the fume hood, and rinse the electrodes for the next person.", act: (S) => { S.on = false; }, no: { red: "Output off first. Pulling a clip on a live circuit can make a spark, and there is hydrogen above the solution.", black: "Output off first. Pulling a clip on a live circuit can make a spark, and there is hydrogen above the solution." } },
    ],
  },
  /* ------------------------------------------------------------------ 2 */
  {
    id: "potential", fov: 44, name: "Choose the right potential", kicker: "All-in-one electrosynthesis stirrer", minutes: 4,
    goal: "Record a cyclic voltammogram, read it, and pick a potential that oxidises the substrate but spares the product.",
    at: [-4.05, 1.35, Math.PI / 2], width: 1.6, more: [["Cyclic voltammetry simulator", "electrochem.html"], ["CV cell in 3D", "instruments.html?i=cvcell"]],
    init: () => ({ vial: false, cv: 0, mode: "", run: 0, go: false }),
    build(b) {
      b.bench(1.6);
      b.part("unit", "Electrosynthesis stirrer", "A stirrer, a potentiostat and a small computer in one box. Vials click into the holder at the back.");
      b.box(0.2, 0.04, 0.34, "#17191e", 0, 0.922, 0.02); b.cyl(0.062, 0.066, 0.035, "#24272e", 0, 0.958, -0.07);
      b.screen("ui", 0.15, 0.1, 0, 0.944, 0.06, 640, 426, [-Math.PI / 2, 0, 0]);
      b.box(0.05, 0.2, 0.025, "#9ca3af", 0, 1.04, -0.15); b.box(0.09, 0.045, 0.06, "#17191e", 0, 1.13, -0.125);
      b.part("cvkey", "CV key", "Starts a cyclic voltammogram: the potential is swept up and back while the current is recorded.");
      b.box(0.034, 0.008, 0.026, "#e2562b", -0.03, 0.944, 0.137);
      b.part("knob", "Dial (turn and press)", "Turn to choose, press to confirm.");
      b.cyl(0.02, 0.02, 0.02, "#30343d", 0.06, 0.951, 0.14);
      b.part("vial", "Vial with electrodes", "Working, counter and reference electrode in the cap. The reference carries almost no current, so its potential stays put.");
      b.move("vial", () => { b.glass(0.022, 0.085, 0.36, 0.945, 0.02); b.cyl(0.02, 0.02, 0.05, "#a5b4fc", 0.36, 0.929, 0.02, null, { alpha: 0.6 }); b.cyl(0.026, 0.026, 0.035, "#111827", 0.36, 1.0, 0.02); b.box(0.005, 0.06, 0.01, "#2b2f38", 0.352, 0.95, 0.02); b.box(0.005, 0.06, 0.01, "#c9ccd3", 0.368, 0.95, 0.02, { metal: 0.8 }); });
      b.part("wash", "Wash bottle and tissues", "For the electrodes after the run.");
      b.cyl(0.035, 0.035, 0.13, "#f8fafc", -0.42, 0.967, -0.02); b.cyl(0.012, 0.02, 0.04, "#3b82f6", -0.42, 1.052, -0.02); b.box(0.22, 0.09, 0.12, "#8fc7f5", -0.6, 0.947, -0.12);
      b.bigScreen("big", 0.62, 0.4, 0.0, 1.5, -0.3, 960, 620);
    },
    tick(S, dt, v) { v.slide("vial", S.vial ? [-0.36, 0.095, -0.09] : [0, 0, 0]); },
    draw: {
      ui(c, W, H, S) { screen(c, W, H, "#0c0f14"); txt(c, S.go ? "Running" : S.mode ? "Ready" : S.cv ? "CV" : S.vial ? "New experiment" : "Insert vial", W / 2, 90, 54, "#fff", "center"); txt(c, S.mode || (S.cv ? "0 → +2.0 → 0 V" : S.vial ? "press CV" : ""), W / 2, 190, 40, "#fb923c", "center"); if (S.go) { c.fillStyle = "#1f2937"; c.fillRect(60, 260, W - 120, 40); c.fillStyle = "#34d399"; c.fillRect(60, 260, (W - 120) * S.run, 40); txt(c, `${Math.round(S.run * 100)} % of the charge`, W / 2, 360, 36, "#a7f3d0", "center"); } },
      big(c, W, H, S) {
        screen(c, W, H); txt(c, "Cyclic voltammogram", 40, 56, 34); const x = 90, y = 100, w = W - 150, h = H - 200;
        axes(c, x, y, w, h, "", "current"); [0, 0.5, 1, 1.5, 2].forEach((E) => txt(c, "+" + E.toFixed(1), x + w * E / 2, y + h + 34, 24, "#94a3b8", "center", 500)); txt(c, "E / V vs. reference", x + w, y + h + 70, 24, "#94a3b8", "right", 500);
        const f = (E) => 0.12 + 0.03 * E + 0.42 * (g(E, 1.18, 0.13) + 0.45 / (1 + Math.exp(-(E - 1.2) * 14))) + 0.36 * (g(E, 1.68, 0.12) + 0.4 / (1 + Math.exp(-(E - 1.7) * 14))) * (E > 1.35 ? 1 : 0.0), bck = (E) => 0.1 + 0.02 * E + 0.24 / (1 + Math.exp(-(E - 1.55) * 9));
        const a = Math.min(1, S.cv * 2), z = Math.max(0, S.cv * 2 - 1);
        if (a) plot(c, x, y, w, h, (u) => f(u * 2) * 0.86, "#fb923c", 300, a); if (z) { c.strokeStyle = "#fdba74"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 200 * z; i++) { const E = 2 - i / 100, X = x + w * E / 2, k = lerp(f(2), bck(2), Math.min(1, i / 25)) - bck(2) + bck(E), Y = y + h - k * 0.86 * h; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); }
        if (S.cv >= 1) { txt(c, "substrate", x + w * 0.54, y + h * 0.36, 28, "#fff", "center"); txt(c, "+1.2 V", x + w * 0.54, y + h * 0.36 + 30, 24, "#fdba74", "center"); txt(c, "product", x + w * 0.83, y + 6, 28, "#fff", "center"); txt(c, "+1.7 V", x + w * 0.83, y + 36, 24, "#fdba74", "center"); }
        else if (!S.cv) txt(c, "no data yet", W / 2, H / 2, 34, "#475569", "center");
      },
    },
    steps: [
      { part: "vial", say: "The electrodes are clean and the vial is filled. Put it where it belongs.", why: "The gold contacts in the holder connect all three electrodes at once.", act: (S) => { S.vial = true; }, no: { cvkey: "There is no vial in the holder yet." } },
      { part: "cvkey", say: "Before any electrolysis, find out at which potentials things happen in this solution.", why: "A CV takes a minute and changes almost nothing in the bulk of the solution.", no: { knob: "First measure. Without a CV every chosen potential is a guess." }, act: (S) => { S.cv = 0.001; } },
      { watch: 5, say: "The potential sweeps from 0 to +2.0 V and back. Watch the large screen.", why: "Two waves on the way up and none on the way back: both oxidations are followed by fast chemistry.", run: (S, p) => { S.cv = Math.max(0.001, p); } },
      { options: [["+1.7 V", 0, "At +1.7 V the product is oxidised as well. You would destroy what you make."], ["+1.2 to +1.3 V", 1], ["+0.6 V", 0, "At +0.6 V there is no current: the substrate does not react yet."]],
        say: "The substrate is oxidised at +1.2 V and the product at +1.7 V. Which potential do you hold?", why: "On the first wave, below the second. This selectivity is the reason to work at constant potential.", act: (S) => { S.mode = "+1.25 V constant"; } },
      { options: [["To know the real potential of the working electrode", 1], ["To carry the current", 0, "That is the job of the counter electrode. Current through a reference would shift its potential."], ["To stir the solution", 0, "That is the stir bar."]],
        say: "Constant potential needs a third electrode, the reference. What is it for?", why: "A two-electrode voltage includes the counter electrode and the resistance of the solution. Only a reference tells you what the substrate really feels." },
      { part: "knob", say: "Confirm the settings and start.", why: "The current now starts high and falls as the substrate is used up. That is normal at constant potential.", act: (S) => { S.go = true; } },
      { watch: 5, say: "Time-lapse of the electrolysis.", why: "Finished. The current has dropped to a few per cent of the starting value.", run: (S, p) => { S.run = p; } },
      { part: "wash", say: "The run is done. What do the electrodes need before the next person uses them?", why: "Rinse and wipe at once: dried polymer on graphite ruins the next experiment, and the next person will not know why.", act: (S) => { S.go = false; S.mode = ""; S.vial = false; } },
    ],
  },
  /* ------------------------------------------------------------------ 3 */
  {
    id: "hplc", fov: 56, name: "Run an HPLC sample", kicker: "HPLC with UV detector", minutes: 6,
    goal: "Take the instrument from “ready?” to a chromatogram you can trust, and leave it in good order.",
    at: [-2.55, -2.85, 0], width: 2.3, more: [["Full HPLC simulator with software", "simulator.html?f=pain"], ["Chromatography simulator", "chromatography.html"], ["HPLC in 3D", "instruments.html?i=hplc"]],
    init: () => ({ lamp: false, purge: false, bar: 0, run: 0, vial: false, msg: "Not ready" }),
    build(b) {
      b.bench(2.3);
      const mod = (id, name, desc, y, h, dark) => { b.part(id, name, desc); b.box(0.36, h - 0.012, 0.42, "#eef0f2", -0.55, y + h / 2, -0.05); if (dark) b.box(0.33, h * 0.55, 0.008, "#171b26", -0.55, y + h * 0.52, 0.163, { rough: 0.25 }); };
      b.box(0.38, 0.03, 0.44, "#d9dde1", -0.55, 1.435, -0.05); 
      mod("sampler", "Autosampler", "Picks a few µL from a vial and injects them into the flowing solvent.", 0.9, 0.2, 1);
      mod("column", "Column oven", "Keeps the C18 column at constant temperature, so retention times repeat.", 1.1, 0.17);
      mod("detector", "UV detector", "Measures absorbance after the column. The lamp needs time to become stable.", 1.27, 0.15, 1);
      b.cyl(0.006, 0.006, 0.006, "#22c55e", -0.7, 1.285, 0.163, [Math.PI / 2, 0, 0], { id: "lampled" });
      b.part("pump", "Pump with purge valve", "Mixes the solvents and pushes them through the column at up to several hundred bar.");
      b.box(0.36, 0.2, 0.42, "#eef0f2", -0.08, 1.0, -0.05); b.box(0.33, 0.12, 0.008, "#171b26", -0.08, 1.0, 0.163, { rough: 0.25 }); b.cyl(0.014, 0.014, 0.03, "#111827", 0.04, 0.93, 0.17, [Math.PI / 2, 0, 0]);
      b.box(0.36, 0.05, 0.42, "#dfe3e7", -0.08, 1.125, -0.05);
      b.part("solvents", "Solvent bottles", "A: water with a little acid. B: acetonitrile. The inlet filters must stay under the surface.");
      b.glass(0.05, 0.2, -0.08, 1.25, -0.05); b.cyl(0.047, 0.047, 0.12, "#9cc9f5", -0.08, 1.212, -0.05, null, { alpha: 0.6 }); b.cyl(0.022, 0.022, 0.03, "#1e4fa3", -0.08, 1.365, -0.05);
      b.glass(0.05, 0.2, 0.04, 1.25, -0.05, "#8a5a2b"); b.cyl(0.022, 0.022, 0.03, "#1e4fa3", 0.04, 1.365, -0.05);
      b.tube([[-0.08, 1.37, -0.05], [-0.05, 1.47, 0.02], [0.13, 1.35, 0.1], [0.115, 1.02, 0.15]], 0.003, "#f1f5f9"); b.tube([[0.04, 1.37, -0.05], [0.08, 1.45, 0.02], [0.15, 1.3, 0.1], [0.115, 0.98, 0.15]], 0.003, "#f1f5f9");
      b.part("waste", "Waste bottle", "Everything that leaves the detector ends here. It needs a vented cap, a label and enough free space.");
      b.cyl(0.075, 0.075, 0.2, "#eef2f5", -0.22, 1.25, -0.08, null, { alpha: 0.75 }); b.cyl(0.03, 0.045, 0.05, "#eef2f5", -0.22, 1.375, -0.08, null, { alpha: 0.75 }); b.cyl(0.032, 0.032, 0.025, "#9ca3af", -0.22, 1.41, -0.08); b.cyl(0.07, 0.07, 0.07, "#c8b98a", -0.22, 1.187, -0.08, null, { alpha: 0.7 });
      b.label("HPLC waste", 0.1, -0.22, 1.27, -0.003);
      b.part("vials", "Sample vials and syringe filter", "Your sample, dissolved in the starting solvent mixture and filtered.");
      b.move("svial", () => { b.glass(0.009, 0.032, 0.25, 0.918, 0.16); b.cyl(0.008, 0.008, 0.016, "#f3c969", 0.25, 0.911, 0.16, null, { alpha: 0.7 }); b.cyl(0.0095, 0.0095, 0.008, "#2563eb", 0.25, 0.938, 0.16); });
      b.box(0.09, 0.012, 0.05, "#e2e8f0", 0.3, 0.906, 0.16); b.cyl(0.013, 0.013, 0.012, "#ffffff", 0.32, 0.92, 0.16);
      b.part("computer", "Instrument computer", "Method, sequence and data. Start the run here.");
      b.box(0.56, 0.35, 0.025, "#15171c", 0.68, 1.16, -0.12); b.box(0.05, 0.12, 0.04, "#15171c", 0.68, 0.96, -0.14); b.box(0.22, 0.012, 0.16, "#15171c", 0.68, 0.906, -0.1); b.box(0.42, 0.018, 0.14, "#1f232b", 0.68, 0.91, 0.17);
      b.screen("pc", 0.53, 0.32, 0.68, 1.16, -0.1065, 1060, 640);
    },
    tick(S, dt, v) { v.glow("lampled", S.lamp ? 1 : 0); v.slide("svial", S.vial ? [-0.8, 0.09, 0.0] : [0, 0, 0]); },
    draw: {
      pc(c, W, H, S) {
        screen(c, W, H, "#0e1626"); c.fillStyle = S.msg === "Ready" || S.run ? "#16a34a" : "#b45309"; c.fillRect(24, 20, 300, 48); txt(c, S.run && S.run < 1 ? "Run in progress" : S.run >= 1 ? "Run finished" : S.msg, 174, 54, 28, "#fff", "center");
        txt(c, `Pump ${S.bar.toFixed(0)} bar · 1.0 mL/min`, 360, 54, 26, "#bfdbfe"); txt(c, `Lamp ${S.lamp ? "on" : "off"} · 254 nm`, W - 24, 54, 26, "#bfdbfe", "right");
        axes(c, 80, 130, W - 130, H - 230, "", "mAU"); [0, 5, 10, 15, 20, 25].forEach((m) => txt(c, m, 80 + (W - 130) * m / 25, H - 64, 22, "#94a3b8", "center", 500)); txt(c, "time / min", W - 50, H - 28, 22, "#94a3b8", "right", 500);
        if (S.run) { c.setLineDash([10, 8]); plot(c, 80, 130, W - 130, H - 230, (u) => (u < 0.6 ? lerp(0.4, 0.95, u / 0.6) : u < 0.8 ? 0.95 : u < 0.84 ? lerp(0.95, 0.4, (u - 0.8) / 0.04) : 0.4) * 0.95, "#475569", 200, S.run); c.setLineDash([]); plot(c, 80, 130, W - 130, H - 230, CHROM, "#7dd3fc", 900, S.run); }
        if (S.run >= 1) { txt(c, "6.3 min", 80 + (W - 130) * 0.25, 340, 26, "#fff", "center"); txt(c, "starting material", 80 + (W - 130) * 0.25, 312, 22, "#cbd5e1", "center"); txt(c, "11.5 min", 80 + (W - 130) * 0.46, 166, 26, "#fff", "center"); txt(c, "product", 80 + (W - 130) * 0.46, 138, 22, "#cbd5e1", "center"); txt(c, "- - %B", W - 60, 160, 22, "#94a3b8", "right"); }
      },
    },
    steps: [
      { part: "waste", say: "Before anything flows: where will a day’s worth of solvent end up? Check it.", why: "Half empty, labelled and vented. At 1 mL/min a run of 25 min adds 25 mL, and an overnight sequence most of a litre.", no: { pump: "The pump comes soon. First make sure that what it pumps has somewhere to go." } },
      { part: "solvents", say: "Now check what goes in.", why: "Enough of both, and the filters are under the surface. Water without additive grows algae and bacteria, so change it every few days." },
      { part: "pump", say: "A solvent was changed yesterday, so there may be air in the lines. Get rid of it.", why: "Open the purge valve, flush each line at high flow, and close the valve again. With the valve open the solvent bypasses the column.", act: (S) => { S.purge = true; S.msg = "Equilibrating"; S.bar = 60; } },
      { part: "detector", say: "One part needs about half an hour to become stable. Switch it on now.", why: "A cold lamp drifts, and the baseline drifts with it.", act: (S) => { S.lamp = true; } },
      { watch: 4, say: "The column is flushed with the starting mixture, 40 % acetonitrile. Watch the pressure.", why: "The pressure is steady at 136 bar and the baseline is flat. Now the column is ready, not before.", run: (S, p) => { S.bar = 60 + 76 * (1 - Math.exp(-p * 5)) + (1 - p) * 4 * Math.sin(p * 60); if (p === 1) S.msg = "Ready"; } },
      { options: [["Filter it (0.2 or 0.45 µm)", 1], ["Inject it, the column is a filter", 0, "It is, once. Particles block the inlet frit, the pressure climbs, and a new column is expensive."], ["Inject a smaller volume", 0, "Fewer particles are still particles."]],
        say: "Your sample is slightly cloudy. What do you do?", why: "If it stays cloudy, it may not dissolve in the starting mixture. Dilute it with that mixture rather than with a stronger solvent, or the peaks will be distorted." },
      { part: "vials", say: "The sample is clear now. Load it.", why: "Vial position noted. The wrong position is the most common mistake of all.", act: (S) => { S.vial = true; } },
      { part: "computer", say: "Method: 40 → 95 % acetonitrile in 15 min, hold, and back to 40 %. Start the run.", why: "Going back to 40 % at the end prepares the column for the next injection.", act: (S) => { S.run = 0.001; } },
      { watch: 7, say: "25 minutes in a few seconds. The dashed line is the share of acetonitrile.", why: "On a C18 column the polar compound leaves first. The less polar product waits for more acetonitrile.", run: (S, p) => { S.run = Math.max(0.001, p); S.bar = 136 - 45 * Math.sin(Math.min(1, p / 0.8) * Math.PI / 2) * (p < 0.8 ? 1 : (1 - (p - 0.8) / 0.2)); } },
      { options: [["No, not from the areas alone", 1], ["Yes, 70 %", 0, "Only if both compounds absorb equally at 254 nm, and they rarely do."]],
        say: "The product peak has 70 % of the total area. Is the conversion 70 %?", why: "Each compound absorbs differently. Use a calibration curve or an internal standard, or check the ratio by ¹H NMR." },
      { part: "pump", say: "You are the last user today. What does the column need?", why: "Flush out the acid with water/acetonitrile, then store the column in mostly acetonitrile. Lamp off, and write in the logbook.", act: (S) => { S.lamp = false; S.bar = 0; S.msg = "Standby"; S.run = 0; S.vial = false; } },
    ],
  },
  /* ------------------------------------------------------------------ 4 */
  {
    id: "qtof", fov: 62, name: "Accurate mass", kicker: "LC/Q-TOF mass spectrometer", minutes: 5,
    goal: "Measure an accurate mass of caffeine, and decide whether you may believe it.",
    at: [0.05, -2.85, 0], width: 2.3, more: [["Full LC/Q-TOF simulator with software", "simulator.html?f=first"], ["Mass spectrometry module", "ms.html"], ["Electrospray in 3D", "instruments.html?i=esi"]],
    init: () => ({ ref: false, tune: 0, run: 0, sample: false, stby: true }),
    build(b) {
      b.bench(2.3);
      b.part("tof", "Q-TOF analyser", "The quadrupole selects ions, and the flight tube measures how long they need. Light ions arrive first.");
      b.box(1.05, 0.42, 0.52, "#e9e9e4", 0.05, 1.115, -0.08); b.box(0.5, 0.42, 0.012, "#1a1a1d", -0.22, 1.115, 0.186, { rough: 0.35 }); b.cyl(0.12, 0.12, 1.05, "#c3cbcd", 0.34, 1.84, -0.12); b.cyl(0.15, 0.15, 0.04, "#3f4650", 0.34, 1.34, -0.12);
      b.box(0.33, 0.17, 0.02, "#0b2a4a", -0.27, 1.01, 0.187, { emissive: "#1d4f86", glow: 0.7 });
      b.part("refb", "Reference solution", "Known ions are sprayed together with the sample, so every spectrum is corrected on the fly.");
      b.tube([[-0.35, 1.085, 0.2], [-0.35, 1.03, 0.2], [-0.347, 0.97, 0.2]], 0.003, "#ffffff");
      b.move("ref", () => { b.glass(0.028, 0.08, -0.7, 0.942, 0.2); b.cyl(0.026, 0.026, 0.05, "#dbeafe", -0.7, 0.928, 0.2, null, { alpha: 0.6 }); });
      b.label("A  Reference", 0.09, -0.35, 1.115, 0.194);
      b.part("tunemix", "Tuning mix", "Compounds of exactly known mass, used to tune the instrument and calibrate the mass axis.");
      b.glass(0.028, 0.08, -0.19, 0.975, 0.206); b.cyl(0.026, 0.026, 0.05, "#dbeafe", -0.19, 0.96, 0.206, null, { alpha: 0.6 }); b.tube([[-0.19, 1.085, 0.206], [-0.19, 1.0, 0.206], [-0.187, 0.95, 0.206]], 0.003, "#ffffff"); b.label("B  Tuning mix", 0.09, -0.19, 1.115, 0.194);
      b.part("source", "Electrospray source", "Turns the solution into a mist of charged droplets, dried by hot nitrogen until only ions are left. It is hot and at several kV.");
      b.box(0.12, 0.24, 0.3, "#f4f4f2", -0.545, 1.12, -0.05); b.cyl(0.045, 0.045, 0.01, "#4b4f58", -0.545, 1.16, 0.104, [Math.PI / 2, 0, 0]); b.box(0.06, 0.1, 0.12, "#f4f4f2", -0.545, 1.29, -0.05);
      b.tube([[-0.545, 1.34, -0.05], [-0.6, 1.5, 0], [-0.8, 1.45, 0.05], [-1.0, 1.2, 0.05]], 0.004, "#b45309");
      b.part("samplev", "Sample vial", "1 mg/mL is far too much for this instrument.");
      b.glass(0.009, 0.032, -0.92, 0.918, 0.16); b.cyl(0.008, 0.008, 0.016, "#e0f2fe", -0.92, 0.911, 0.16, null, { alpha: 0.7 }); b.cyl(0.0095, 0.0095, 0.008, "#2563eb", -0.92, 0.938, 0.16);
      b.part("computer", "Instrument computer", "Start the measurement and read the spectrum.");
      b.box(0.46, 0.3, 0.025, "#15171c", 0.88, 1.12, -0.05, { rot: [0, -0.25, 0] }); b.box(0.05, 0.1, 0.04, "#15171c", 0.88, 0.95, -0.07); b.box(0.2, 0.012, 0.16, "#15171c", 0.88, 0.906, -0.05);
      b.screen("pc", 0.43, 0.27, 0.8765, 1.12, -0.0365, 1000, 628, [0, -0.25, 0]);
    },
    tick(S, dt, v) { v.slide("ref", S.ref ? [0.35, 0.033, 0.0] : [0, 0, 0]); },
    draw: {
      pc(c, W, H, S) {
        screen(c, W, H, "#0e1626"); txt(c, S.run ? "Spectrum · ESI +" : S.tune ? (S.tune < 1 ? "Calibrating…" : "Calibration passed") : S.stby ? "Standby" : "Ready", 40, 56, 34);
        axes(c, 70, 110, W - 120, H - 200, "m/z", "intensity");
        const P = S.run ? [[195.0882, 1, "195.0882"], [217.0701, 0.34, "217.0701"], [121.0509, 0.22, "121.0509 ref"]] : S.tune ? [[118.09, 0.6, "118.09"], [322.05, 1, "322.05"], [622.03, 0.75, "622.03"], [922.01, 0.5, "922.01"]] : [];
        const [lo, hi] = S.run ? [100, 260] : [50, 1000], k = S.run || S.tune;
        P.forEach(([m, I, l]) => { const X = 70 + (W - 120) * (m - lo) / (hi - lo), h = (H - 250) * I * Math.min(1, k); c.fillStyle = l.includes("ref") ? "#94a3b8" : "#5eead4"; c.fillRect(X - 3, H - 90 - h, 6, h); if (k >= 1) txt(c, l, X, H - 102 - h, 26, "#fff", "center"); });
      },
    },
    steps: [
      { options: [["Dilute to about 1–10 µg/mL", 1], ["Inject it as it is", 0, "A hundred times too much. The detector saturates, the mass shifts, and you will see this compound in everybody’s spectra for days."], ["Add sodium chloride for conductivity", 0, "Salt suppresses the signal and coats the source."]],
        say: "Your caffeine sample is 1 mg/mL in methanol. What do you do before you bring it to this instrument?", why: "Electrospray is extremely sensitive. Dilute in methanol or acetonitrile/water, and filter.", act: (S) => { S.sample = true; } },
      { part: "tunemix", say: "The last calibration is from last week. Use the solution with exactly known masses.", why: "Tuning adjusts the voltages, and calibration links flight time to m/z.", act: (S) => { S.stby = false; S.tune = 0.01; }, no: { computer: "You could measure, but you could not trust the fourth decimal." } },
      { watch: 4, say: "Calibrating with four known ions between m/z 118 and 922.", why: "Flight time grows with the square root of m/z. The room only has to warm by a degree to stretch the tube and shift the masses.", run: (S, p) => { S.tune = Math.max(0.01, p); } },
      { part: "refb", say: "Look at the two solution positions in the lit window. Something is missing. Fix it.", why: "The reference tube was hanging in air. Without reference ions the calibration slowly drifts away during the day.", act: (S) => { S.ref = true; } },
      { options: [["No, it is hot and under high voltage", 1], ["Yes, with gloves", 0, "Gloves do not help against several kV or 300 °C gas."]],
        say: "A drop of salt has dried on the source. May you open it now and wipe it?", why: "Set the instrument to standby, let the source cool, and follow the procedure of the person responsible for it." },
      { part: "computer", say: "Calibrated, with reference and a diluted sample. Start the measurement.", why: "Positive mode: caffeine has basic nitrogens and takes up a proton easily.", act: (S) => { S.tune = 0; S.run = 0.01; } },
      { watch: 3, say: "Collecting spectra.", why: "Three signals: two from your sample, and the reference ion at m/z 121.", run: (S, p) => { S.run = Math.max(0.01, p); } },
      { options: [["2.6 ppm", 1], ["26 ppm", 0, "Difference 0.0005, divided by 195.0877, times one million."], ["0.0005 ppm", 0, "0.0005 is the difference in m/z units, not in ppm."]],
        say: "Calculated for C₈H₁₀N₄O₂ + H⁺: 195.0877. Found: 195.0882. What is the mass error?", why: "(195.0882 − 195.0877) / 195.0877 × 10⁶ = 2.6 ppm. Journals usually ask for 5 ppm or better." },
      { options: [["The sodium adduct [M + Na]⁺", 1], ["An impurity 22 units heavier", 0, "Always check the usual adducts first: +Na is 21.98 above +H."], ["The ¹³C isotope peak", 0, "That one would be at 196.09, one unit higher."]],
        say: "What is the second signal at m/z 217.0701?", why: "M + 22.9892 = 217.0696. Sodium comes from glass, solvents and fingers. The adduct supports your molecular mass." },
      { options: [["No, isomers have the same mass", 1], ["Yes, 2.6 ppm is proof", 0, "It supports the formula C₈H₁₀N₄O₂, but says nothing about how the atoms are connected."]],
        say: "Does this prove that the compound is caffeine?", why: "The mass gives the formula. For the structure you need NMR, or fragments compared with a real sample." },
    ],
  },
  /* ------------------------------------------------------------------ 5 */
  {
    id: "solvent", fov: 52, name: "Take dry solvent", kicker: "Solvent purification system", minutes: 5,
    goal: "Collect 50 mL of dry, oxygen-free THF without letting air into the flask or the system.",
    at: [2.6, -2.85, 0], width: 2.0, more: [["Schlenk line in 3D", "instruments.html?i=schlenk"], ["Synthesis toolbox", "synthesis.html"]],
    init: () => ({ flask: false, valve: 0, gas: false, cycles: 0, fill: 0, log: false }),
    build(b) {
      b.bench(2.0); b.hood(2.0);
      b.part("column", "Drying column", "Activated alumina holds back water and peroxides. No heating and no sodium, unlike a still.");
      b.box(0.7, 0.86, 0.05, "#191a1e", 0, 1.39, -0.22); b.cyl(0.075, 0.075, 0.46, "#d9d4c4", -0.2, 1.36, -0.1, null, { metal: 0.9, rough: 0.22 }); b.cyl(0.1, 0.1, 0.035, "#b9b4a6", -0.2, 1.61, -0.1, null, { metal: 0.8, rough: 0.3 }); b.cyl(0.02, 0.02, 0.1, "#b9b4a6", -0.2, 1.68, -0.1, null, { metal: 0.8 }); b.cyl(0.02, 0.02, 0.09, "#b9b4a6", -0.2, 1.09, -0.1, null, { metal: 0.8 });
      b.part("valve", "Three-way valve", "Evacuate, closed or dispense: only one at a time.");
      b.cyl(0.085, 0.085, 0.012, "#efeee9", 0.15, 1.55, -0.185, [Math.PI / 2, 0, 0]); b.label("CLOSED", 0.09, 0.15, 1.652, -0.188); b.label("EVACUATE", 0.09, 0.02, 1.53, -0.188); b.label("DISPENSE", 0.09, 0.28, 1.53, -0.188);
      b.spinner("handle", () => { b.box(0.022, 0.09, 0.022, "#101114", 0, 0.03, 0); }, 0.15, 1.55, -0.165);
      b.part("gas", "Inert gas valve", "Lets argon or nitrogen into the flask.");
      b.cyl(0.022, 0.022, 0.03, "#16a34a", 0.0, 1.4, -0.18, [Math.PI / 2, 0, 0]);
      b.part("flask", "Dry round-bottom flask", "From the oven, cooled under vacuum. Round and without scratches, because it will be evacuated.");
      b.cyl(0.009, 0.009, 0.16, "#b9b4a6", 0.15, 1.38, -0.16, null, { metal: 0.8 });
      b.move("flask", () => { b.sphere(0.055, "#d6ecff", 0.5, 0.985, 0.08, { alpha: 0.32 }); b.glass(0.016, 0.07, 0.5, 1.07, 0.08); b.cyl(0.022, 0.022, 0.012, "#dc2626", 0.5, 1.085, 0.08); b.cyl(0.05, 0.05, 0.03, "#c69c6d", 0.5, 0.912, 0.08, null, { id: "ring" }); });
      b.sphere(0.05, "#a9d4ff", 0.15, 1.215, -0.16, { alpha: 0.55, id: "thf" });
      b.part("logbook", "Logbook", "Name, date, solvent and amount. It tells the group when the column must be changed.");
      b.box(0.2, 0.012, 0.28, "#f4f1e6", -0.6, 0.907, 0.1, { rot: [0, 0.2, 0] }); b.box(0.012, 0.012, 0.15, "#2740a8", -0.56, 0.918, 0.1, { rot: [0, 0.7, 0] });
      b.part("gauge", "Pressure gauge", "Shows whether the flask is under vacuum or under gas.");
      b.cyl(0.04, 0.04, 0.02, "#f8fafc", 0.28, 1.36, -0.18, [Math.PI / 2, 0, 0]); b.spinner("needle", () => { b.box(0.004, 0.032, 0.004, "#dc2626", 0, 0.012, 0); }, 0.28, 1.36, -0.166);
      b.bigScreen("board", 0.5, 0.3, 0.62, 1.62, -0.24, 800, 480);
    },
    tick(S, dt, v) { v.slide("flask", S.flask ? [-0.35, 0.23, -0.24] : [0, 0, 0]); v.turn("handle", [0, 1.75, -1.75][S.valve]); v.turn("needle", S.flask ? (S.gas ? -1.2 : S.valve === 1 ? 1.9 : S.cycles ? -0.6 : 0) : 0); v.scale("thf", S.flask ? Math.max(0.001, S.fill) : 0.001); v.show("ring", !S.flask); },
    draw: { board(c, W, H, S) { screen(c, W, H); txt(c, "THF · column 1", 40, 64, 40); txt(c, `Valve: ${["closed", "evacuate", "dispense"][S.valve]}`, 40, 150, 36, "#7dd3fc"); txt(c, `Flask: ${!S.flask ? "not connected" : S.gas ? "under argon" : S.valve === 1 ? "under vacuum" : S.fill ? "filled" : S.cycles ? "under argon" : "air"}`, 40, 215, 36, "#a7f3d0"); txt(c, `Vacuum / argon cycles: ${S.cycles} of 3`, 40, 280, 36, "#fde68a"); txt(c, `Collected: ${Math.round(S.fill * 50)} mL`, 40, 345, 36, "#fff"); if (S.log) txt(c, "✓ written in the logbook", 40, 420, 34, "#86efac"); } },
    steps: [
      { part: "logbook", say: "Before you connect anything: is this the right solvent, and is the column still good?", why: "The book shows how much has been taken from this column. Near its limit the solvent is no longer dry, and nothing looks different.", no: { flask: "First check what you are about to take, and whether the column can still dry it." } },
      { options: [["A round-bottom flask from the oven, without cracks", 1], ["An Erlenmeyer flask, it stands better", 0, "Flat-bottomed glass can implode under vacuum."], ["Any flask rinsed with acetone", 0, "Traces of acetone and water: that is what you are trying to avoid."]],
        say: "The flask will be evacuated. Which one do you take?", why: "Round glass spreads the force of the vacuum evenly. Wear safety glasses and keep the sash down." },
      { part: "flask", say: "Connect the flask and secure it.", why: "Always a clip: when gas comes in, an unsecured flask falls off.", act: (S) => { S.flask = true; } },
      { part: "valve", say: "The flask is full of air. Remove it.", why: "Valve to “evacuate”. The air goes out through the vacuum pump.", act: (S) => { S.valve = 1; }, no: { gas: "Opening the gas now would only mix argon into the air." } },
      { part: "gas", say: "Fill the empty flask with inert gas.", why: "One cycle removes most of the air, and what remains is diluted each time.", act: (S) => { S.valve = 0; S.gas = true; S.cycles = 1; } },
      { options: [["Three cycles in total", 1], ["One is enough", 0, "If each cycle leaves about 1 % of the air, one cycle leaves 1 %, two leave 0.01 %, and three leave 0.0001 %."], ["Ten, to be safe", 0, "After three the leaks and the wet glass matter more. Heat the glass instead."]],
        say: "How often do you repeat vacuum and argon?", why: "Three is the usual rule: the oxygen left falls by the same factor every time.", act: (S) => { S.gas = false; S.cycles = 3; } },
      { part: "valve", say: "The flask is evacuated one last time. Let the solvent in, slowly.", why: "Argon pressure on the solvent tank and the vacuum in your flask move the solvent through the alumina. Slow flow gives it time to dry.", act: (S) => { S.valve = 2; } },
      { watch: 5, say: "Collecting. Watch the level and never fill the flask more than about two thirds.", why: "50 mL in a 100 mL flask. There is room left for the gas.", run: (S, p) => { S.fill = p; } },
      { part: "valve", say: "You have your 50 mL.", why: "Close it completely, and check that nothing drips.", act: (S) => { S.valve = 0; }, no: { flask: "The valve is still open. Solvent would run into the hood.", gas: "Close the solvent first, or gas pushes back into the column." } },
      { part: "gas", say: "The space above the solvent is still under vacuum. What must happen before you take the flask off?", why: "With a slight overpressure of argon, gas flows out when you open it, and no air comes in.", act: (S) => { S.gas = true; } },
      { options: [["It has no stabiliser: label it and use it soon", 1], ["Keep it on the shelf for the winter", 0, "THF from a column forms explosive peroxides on standing, faster than THF from the bottle."], ["Distil it to dryness to be sure", 0, "Never. Distilling an ether to dryness concentrates peroxides."]],
        say: "The alumina also removed the stabiliser (BHT). What does that mean for your THF?", why: "Write the solvent and today’s date on the flask, keep it dark and under argon, and test for peroxides before any later use." },
      { part: "logbook", say: "Last step, the one that people forget.", why: "Name, date, 50 mL. The next person can now trust the column.", act: (S) => { S.log = true; S.gas = false; S.flask = false; S.fill = 0; } },
    ],
  },
  /* ------------------------------------------------------------------ 6 */
  {
    id: "vacuum", fov: 55, name: "Start and stop a vacuum pump", kicker: "Oil pump with cold trap", minutes: 5,
    goal: "Dry a product on the vacuum line, and shut everything down without liquid oxygen or oil in the wrong place.",
    at: [4.05, -0.4, -Math.PI / 2], width: 2.0, more: [["Schlenk line in 3D", "instruments.html?i=schlenk"], ["Rotary evaporator in 3D", "instruments.html?i=rotavap"]],
    init: () => ({ on: false, p: 1013, trap: false, ln2: false, ballast: false, tap: false, vent: false }),
    build(b) {
      b.bench(2.0);
      b.part("oil", "Oil level window", "The oil seals and lubricates the pump. It should be clear and between MIN and MAX.");
      b.box(0.045, 0.1, 0.012, "#cbd5e1", -0.62, 1.03, 0.206); b.box(0.028, 0.08, 0.012, "#e0b24a", -0.62, 1.022, 0.21, { alpha: 0.9 });
      b.part("pump", "Rotary vane pump", "Oil-sealed, down to about 10⁻³ mbar. It hates solvent vapour, which dissolves in the oil.");
      b.box(0.26, 0.24, 0.36, "#eceae4", -0.55, 1.03, 0.02); b.box(0.22, 0.2, 0.2, "#d4d6d3", -0.55, 1.01, -0.24); b.box(0.2, 0.025, 0.05, "#5b6660", -0.55, 1.165, -0.12);
      b.part("switch", "Pump switch", "On and off.");
      b.box(0.035, 0.025, 0.012, "#b91c1c", -0.49, 1.09, 0.206, { id: "sw" });
      b.part("ballast", "Gas ballast valve", "Lets a little air into the pump, so solvent vapour leaves with it instead of condensing in the oil.");
      b.cyl(0.028, 0.028, 0.025, "#4b5563", -0.62, 1.162, 0.06);
      b.part("exhaust", "Exhaust hose", "Carries oil mist and solvent vapour to the ventilation.");
      b.tube([[-0.48, 1.15, -0.05], [-0.48, 1.4, -0.1], [-0.6, 1.75, -0.26], [-0.6, 2.2, -0.34]], 0.024, "#c9a56b");
      b.part("trap", "Cold trap", "Freezes out solvent vapour before it reaches the pump.");
      b.glass(0.03, 0.26, -0.12, 1.16, 0.02); b.cyl(0.012, 0.012, 0.2, "#d6ecff", -0.12, 1.2, 0.02, null, { alpha: 0.5 }); b.tube([[-0.12, 1.29, 0.02], [-0.2, 1.36, 0.02], [-0.4, 1.32, 0.05], [-0.52, 1.15, 0.1]], 0.011, "#e9d9a5");
      b.move("dewar", () => { b.cyl(0.065, 0.065, 0.22, "#1d3fa8", -0.12, 1.012, 0.2, null, { rough: 0.3 }); b.cyl(0.066, 0.066, 0.012, "#cbd5e1", -0.12, 1.125, 0.2, null, { metal: 0.7 }); });
      b.mist("fog", -0.12, 1.24, 0.02);
      b.part("dewarp", "Dewar with liquid nitrogen", "−196 °C. Needs a face shield, cryo gloves and good ventilation.", "dewar");
      b.part("tap", "Tap to the vacuum line", "Connects the line and your flask to the pump.");
      b.tube([[-0.12, 1.26, 0.02], [0.05, 1.32, 0.02], [0.2, 1.32, 0]], 0.011, "#e9d9a5"); b.cyl(0.018, 0.018, 0.9, "#d6ecff", 0.55, 1.32, 0, [0, 0, Math.PI / 2], { alpha: 0.5 }); b.spinner("tapk", () => { b.box(0.02, 0.06, 0.02, "#2563eb", 0, 0, 0); }, 0.26, 1.32, 0.035);
      b.part("vent", "Vent valve", "Lets air into the trap and the pump inlet.");
      b.spinner("ventk", () => { b.box(0.018, 0.05, 0.018, "#16a34a", 0, 0, 0); }, 0.0, 1.35, 0.045); b.cyl(0.008, 0.008, 0.06, "#d6ecff", 0.0, 1.35, 0.015, null, { alpha: 0.6 });
      b.part("sample", "Flask with your product", "Still wet with solvent.");
      b.tube([[0.72, 1.31, 0], [0.74, 1.22, 0.05], [0.72, 1.15, 0.1]], 0.009, "#e9d9a5"); b.sphere(0.05, "#d6ecff", 0.72, 1.06, 0.1, { alpha: 0.35 }); b.glass(0.014, 0.06, 0.72, 1.13, 0.1); b.cyl(0.03, 0.02, 0.012, "#ffffff", 0.72, 1.022, 0.1); b.cyl(0.05, 0.05, 0.03, "#c69c6d", 0.72, 0.995, 0.1); b.cyl(0.012, 0.012, 0.09, "#6b7280", 0.72, 0.94, 0.1);
      b.bigScreen("gauge", 0.5, 0.3, 0.5, 1.68, -0.3, 800, 480);
    },
    tick(S, dt, v) { v.slide("dewar", S.ln2 ? [0, 0.115, -0.18] : [0, 0, 0]); v.fog("fog", S.ln2); v.turn("tapk", S.tap ? 0 : Math.PI / 2); v.turn("ventk", S.vent ? 0 : Math.PI / 2); v.glow("sw", S.on ? 1 : 0); const goal = !S.on ? (S.vent ? 1013 : S.p) : S.vent ? 1013 : S.ballast ? 0.4 : S.tap ? 0.05 : 0.008; if (Math.abs(Math.log(S.p / goal)) > 0.01) S.p = Math.exp(lerp(Math.log(S.p), Math.log(goal), Math.min(1, dt * 1.4))); },
    draw: { gauge(c, W, H, S) { screen(c, W, H); txt(c, "Pressure at the pump", 40, 60, 34); txt(c, (S.p > 10 ? S.p.toFixed(0) : S.p.toFixed(S.p < 0.1 ? 3 : 2)) + " mbar", 40, 170, 84, S.p < 1 ? "#86efac" : "#fde68a", "left", 700); [["Pump", S.on ? "on" : "off"], ["Gas ballast", S.ballast ? "open" : "closed"], ["Trap", S.ln2 ? "cold (−196 °C)" : "warm"], ["Line", S.tap ? "open" : "closed"]].forEach(([a, z], i) => { txt(c, a, 40, 250 + i * 54, 32, "#94a3b8"); txt(c, z, 270, 250 + i * 54, 32, "#fff"); }); } },
    steps: [
      { part: "oil", say: "The pump has not been used for a week. What do you check first?", why: "Clear oil, between MIN and MAX. Brown or milky oil means solvent or water: change it before use.", no: { switch: "Look before you start: a pump without good oil is ruined quickly." } },
      { part: "exhaust", say: "The pump will blow out oil mist and solvent vapour. Check where they go.", why: "Into the ventilation, not into the room. The hose must not be kinked." },
      { part: "ballast", say: "Cold oil takes up vapour easily. Help the pump to stay clean while it warms up.", why: "Gas ballast open for the first 20 minutes or so. The final vacuum is a little worse, but the oil lives longer.", act: (S) => { S.ballast = true; } },
      { part: "switch", say: "The line is closed and the trap is empty and clean. Start the pump.", why: "The trap is still warm on purpose. The next question is about that.", act: (S) => { S.on = true; S.vent = false; } },
      { options: [["Air would condense to liquid oxygen in it", 1], ["The glass would break", 0, "Good glass survives it. The real danger is chemical."], ["The nitrogen would boil away", 0, "It would, a little. But that is not dangerous."]],
        say: "Why must the pump run, and the trap be under vacuum, before you raise the liquid nitrogen?", why: "Oxygen boils at −183 °C and the trap is at −196 °C. Air drawn through a cold trap leaves pale blue liquid oxygen, and with organic solvent that is an explosive." },
      { part: "dewarp", alt: ["trap"], say: "The trap is under vacuum. Now cool it.", why: "Slowly, with face shield and cryo gloves.", act: (S) => { S.ln2 = true; }, no: { tap: "The solvent from your flask would go straight into the pump oil. Trap first." } },
      { part: "ballast", say: "The pump is warm and the trap is cold. Now you want the best vacuum.", why: "Ballast closed: the pressure drops by more than a factor of ten.", act: (S) => { S.ballast = false; } },
      { part: "tap", say: "Connect your product to the vacuum, carefully.", why: "Open slowly, or the powder flies into the line. Glass wool in the neck helps.", act: (S) => { S.tap = true; } },
      { watch: 5, say: "The solvent leaves the flask and freezes in the trap.", why: "Dry when the mass no longer changes: weigh, dry again, weigh again." },
      { part: "tap", say: "Finished. The shutdown is the risky part, and it has an order. Start by separating the line from the pump.", why: "Now nothing new can reach the trap. The exact order of the next steps differs a little between labs. The rule that never changes: no air into a cold trap.", act: (S) => { S.tap = false; }, no: { switch: "If the pump stops now, the cold trap can pull air in, and oil can climb back into the line.", vent: "Air must never enter while the trap is cold: that is how liquid oxygen forms." } },
      { part: "dewarp", alt: ["trap"], say: "What has to go before any air may enter?", why: "Dewar down while the pump still runs. If you ever see blue liquid: raise the dewar again, keep the pump running, close the sash, warn everybody, leave, and call the person responsible.", act: (S) => { S.ln2 = false; }, no: { vent: "The trap is still at −196 °C. Air would condense in it.", switch: "Not yet. While the trap is cold, the pump has to keep running." } },
      { part: "switch", say: "The trap is no longer cooled. Switch the pump off.", why: "And do the next step at once.", act: (S) => { S.on = false; }, no: { vent: "Nearly. First stop the pump, otherwise it only pumps room air." } },
      { part: "vent", say: "The pump inlet is still under vacuum and could suck the oil upwards. Prevent it.", why: "Air in, oil stays down, and the thawing solvent cannot build up pressure in a closed trap.", act: (S) => { S.vent = true; } },
      { options: [["Empty it in the fume hood, into the right waste", 1], ["Leave it, it evaporates", 0, "Into the room, and the next user starts with a wet trap."], ["Pour it down the sink", 0, "It is organic solvent waste."]],
        say: "The trap has thawed and holds a few mL of solvent.", why: "A clean, dry trap is the starting point for the next person." },
    ],
  },
];
