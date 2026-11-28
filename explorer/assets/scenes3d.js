/* Instrument scenes for the 3D lab. Schematic, not to scale. */
(function () {
  const PI = Math.PI, MA = Math.acos(1 / Math.sqrt(3)); // magic angle 54.74°
  const C = { steel: '#c3c9d2', dark: '#4b5262', copper: '#c8743a', gold: '#d6a531', glass: '#bfe3ff', white: '#f3f4f6', blue: '#3b82f6', cyan: '#67c7dc', panel: '#e6e8ec' };
  function frac(x) { return x - Math.floor(x); }
  function rnd(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  /* helper factory bound to a scene */
  function H(S, cam) {
    const M = E3.mesh;
    const h = {
      M,
      add(id, label, tris, o = {}, desc = '') { return S.add(Object.assign({ id, label, tris, desc }, o)); },
      deco(tris, o = {}) { return S.add(Object.assign({ id: null, label: null, tris }, o)); },
      cutV(gap = 1.9) { const a = Math.atan2(Math.cos(cam.yaw), Math.sin(cam.yaw)); return { a0: a + gap / 2, a1: a - gap / 2 + 2 * PI }; },
      cutX(gap = 1.9) { const a = Math.atan2(Math.cos(cam.pitch) * Math.cos(cam.yaw), -Math.sin(cam.pitch)); return { a0: a + gap / 2, a1: a - gap / 2 + 2 * PI }; },
      tf(pts, rot, pos) { const m = E3.rotM(rot || [0, 0, 0]); return pts.map(p => E3.V.add(E3.mv(m, p), pos || [0, 0, 0])); },
      ground(y, r = 4.2) { const dk = document.body.classList.contains('dark'); h.deco(M.cyl(r, 0.04, { seg: 48 }), { pos: [0, y, 0], color: dk ? '#3a4766' : '#cfcabd', alpha: dk ? 0.35 : 0.22, shiny: 0 }); },
      arrow(from, to, r, color, id, label, desc) {
        const d = E3.V.sub(to, from), L = E3.V.len(d), dir = E3.V.norm(d);
        // rotation taking +y to dir
        const yaw = Math.atan2(dir[0], dir[2]), pitch = Math.acos(Math.max(-1, Math.min(1, dir[1])));
        const rot = [pitch, yaw, 0];
        const m = E3.rotM([0, 0, 0]);
        const shaft = M.cyl(r, L * 0.82, { seg: 12 }).map(t => t.map(v => [v[0], v[1] + L * 0.41, v[2]]));
        const head = M.cyl(r * 2.6, L * 0.18, { r2: 0.001, seg: 14 }).map(t => t.map(v => [v[0], v[1] + L * 0.91, v[2]]));
        // apply rotation: Rx(pitch) then Ry(yaw)
        const tr = tris => tris.map(t => t.map(v => { const a = E3.rotM([pitch, 0, 0]), b = E3.rotM([0, yaw, 0]); return E3.V.add(E3.mv(b, E3.mv(a, v)), from); }));
        return h.add(id, label, tr(shaft).concat(tr(head)), { color, shiny: .4 }, desc);
      }
    };
    return h;
  }

  const SCENES = [];

  /* ======================= 1. Solution NMR ======================= */
  SCENES.push({
    id: 'nmr', name: 'Solution NMR spectrometer', kicker: 'NMR · 400–1200 MHz',
    intro: 'A superconducting coil bathed in liquid helium makes a very strong, very stable magnetic field (9.4 T for 400 MHz). The sample sits in the centre of the field inside the probe; radio-frequency pulses tip the nuclear spins and the probe coil picks up their faint signal (the FID).',
    cam: { yaw: -0.6, pitch: 0.3, dist: 10.5, target: [0.6, -0.1, 0] },
    tour: ['magnet', 'he', 'n2', 'cryo', 'bore', 'probe', 'rfcoil', 'tube', 'console'],
    build(S, cam) {
      const h = H(S, cam), M = h.M, cut = h.cutV(1.9);
      h.ground(-2.35, 3.2);
      const edge = (r, y) => [r * Math.cos(cut.a0), y, r * Math.sin(cut.a0)];
      h.add('cryo', 'Cryostat (vacuum jacket)', M.cyl(1.55, 2.7, { inner: 1.48, ...cut, seg: 40 }), { pos: [0, 0.2, 0], color: C.steel, double: true, shiny: .6, labelAt: edge(1.52, 1.3) },
        'The stainless-steel outer can. The space inside is under high vacuum — the best thermal insulator — so the cryogens boil off slowly.');
      h.add('n2', 'Liquid N₂ dewar (77 K)', M.cyl(1.3, 2.35, { inner: 1.23, ...cut, seg: 40 }), { pos: [0, 0.2, 0], color: '#7ea6d9', double: true, labelAt: edge(1.27, 0.9) },
        'A radiation shield filled with liquid nitrogen. It intercepts heat before it reaches the expensive helium. Typically refilled every 1–3 weeks.');
      h.add('he', 'Liquid He bath (4.2 K)', M.cyl(1.05, 2.1, { inner: 1.0, ...cut, seg: 40 }), { pos: [0, 0.2, 0], color: '#a8dfeb', double: true, labelAt: edge(1.02, 0.5) },
        'The coil sits immersed in liquid helium at 4.2 K, where its NbTi/Nb₃Sn wire is superconducting. Modern magnets often recondense the helium so it is hardly lost.');
      h.add('magnet', 'Superconducting coil', M.tube(E3.helix(0.74, 1.2, 13), 0.065, 8), { pos: [0, 0.2, 0], color: C.copper, shiny: .6, labelAt: edge(0.8, -0.1) },
        'Kilometres of superconducting wire carry a persistent current with no power supply. The field B₀ (vertical here) sets the Larmor frequency: ¹H precesses at 400 MHz in 9.4 T.');
      h.add('bore', 'Room-temperature bore', M.cyl(0.3, 3.3, { inner: 0.26, seg: 28 }), { pos: [0, 0.2, 0], color: '#8b93a1', labelAt: [0, 1.85, 0.3] },
        'A warm tube through the centre of the magnet. The probe slides in from below; the sample drops in from the top on a cushion of air. Shim coils around the bore make the field homogeneous to ~1 part per billion.');
      h.add('probe', 'Probe', M.cyl(0.21, 2.6, { seg: 20 }), { pos: [0, -1.05, 0], color: C.dark, labelAt: [0, -1.9, 0.2] },
        'Holds the RF coils, tuning/matching circuitry and a deuterium lock channel. Cryoprobes cool the electronics to ~20 K for ~4× better sensitivity.');
      h.add('rfcoil', 'RF coil', M.tube(E3.helix(0.13, 0.32, 5), 0.018, 6), { pos: [0, 0.25, 0], labelAt: [0, 0.25, 0.13], color: C.gold, shiny: .8, glow: t => (frac(t / 2) < 0.12 ? 0.6 : 0) },
        'Transmits the short RF pulse (≈10 µs) that tips the magnetisation, then listens to the free-induction decay. A Fourier transform turns the FID into the spectrum.');
      h.add('tube', 'NMR tube (5 mm)', M.cyl(0.045, 2.1, { seg: 12 }), { pos: [0, 1.2, 0], color: C.glass, alpha: .55, zBias: -0.05, labelAt: [0, 2.25, 0] },
        'Thin-walled glass tube with ~0.6 mL of solution in a deuterated solvent (e.g. CDCl₃). The ²H signal is used to “lock” the field against drift.');
      h.deco(M.cyl(0.04, 0.45, { seg: 12 }), { pos: [0, 0.3, 0], color: '#f2c94c' });
      h.add('spinner', 'Spinner turbine', M.cyl(0.13, 0.16, { seg: 16 }), { pos: [0, 2.05, 0], color: C.blue },
        'Holds the tube at the right depth. Spinning at ~20 Hz used to average residual field inhomogeneity; with good shims it is often switched off.');
      [[0.7, 0.4], [-0.6, 0.6], [0, -0.85]].forEach(([x, z], i) => h.deco(M.cyl(0.11, 0.55, { seg: 14 }), { pos: [x, 1.8, z], color: C.steel }));
      [[1.0, 0.6], [-1.1, 0.5], [0.1, -1.2]].forEach(([x, z]) => h.deco(M.box(0.18, 1.0, 0.18), { pos: [x, -1.85, z], color: '#9aa1ad' }));
      h.add('console', 'Console (RF & computer)', M.box(1.1, 1.9, 0.9), { pos: [3.4, -1.4, -0.6], color: C.panel },
        'Generates the RF pulses (frequency synthesiser + amplifiers), digitises the weak signal from the probe and runs the pulse programs. Pulse sequences like COSY, HSQC or DEPT are just different timing patterns.');
      h.deco(M.tube([[3.0, -2.2, -0.4], [1.5, -2.3, 0], [0.3, -2.3, 0], [0, -2.3, 0]], 0.04, 6), { color: '#333a46' });
      S.particles = t => {
        const out = [];
        for (let i = 0; i < 10; i++) { const a = t * 6 + i * 2 * PI / 10; out.push({ p: [0.03 * Math.cos(a), 0.15 + 0.03 * i, 0.03 * Math.sin(a)], c: '#ef4444', r: 0.018 }); }
        for (let i = 0; i < 8; i++) { const u = frac(t * 0.25 + rnd(i)); out.push({ p: [0.7 + 0.08 * Math.sin(i + t), 2.1 + u * 1.2, 0.4], c: `rgba(170,210,240,${0.7 * (1 - u)})`, r: 0.05 }); }
        return out;
      };
    }
  });

  /* ======================= 2. Solid-state NMR (MAS) ======================= */
  SCENES.push({
    id: 'ssnmr', name: 'Magic-angle spinning probe', kicker: 'Solid-state NMR · MAS',
    intro: 'In a solid, molecules cannot tumble, so anisotropic interactions (chemical-shift anisotropy, dipolar couplings) smear signals over kHz. Spinning the sample rapidly at 54.74° to B₀ — where 3cos²θ − 1 = 0 — averages them and gives sharp lines.',
    cam: { yaw: -0.25, pitch: 0.2, dist: 7, target: [-0.3, 0.1, 0] },
    tour: ['b0', 'rotor', 'cap', 'coil', 'stator', 'angle', 'gas'],
    build(S, cam) {
      const h = H(S, cam), M = h.M, tilt = [0, 0, MA];
      h.ground(-2.3, 3.4);
      h.arrow([-2.4, -1.6, 0], [-2.4, 1.8, 0], 0.05, '#6366f1', 'b0', 'B₀ (static field)', 'The magnet’s field points along the bore axis (vertical). Everything about MAS is defined relative to this direction.');
      h.add('stator', 'Stator', M.cyl(0.6, 2.0, { inner: 0.47, ...h.cutV(2.4), seg: 32 }), { rot: tilt, color: '#b8c0cc', double: true, alpha: 1 },
        'Ceramic/plastic housing with air bearings that float the rotor and drive jets that spin it. Set mechanically to the magic angle, then fine-tuned with KBr (⁷⁹Br sidebands).');
      const spin = t => ({ rot: [0, t * 9, 0] });
      h.add('rotor', 'Zirconia rotor (sample inside)', M.cyl(0.26, 1.7, { seg: 24 }), { rot: tilt, color: C.white, alpha: .62, anim: spin, shiny: .6 },
        'A ZrO₂ cylinder (0.7–7 mm diameter) packed with powder. Spins at 5–110 kHz — faster than a jet turbine. Line narrowing gets better the faster you spin.');
      h.deco(M.cyl(0.2, 1.2, { seg: 18 }), { rot: tilt, color: '#f2994a', alpha: .9 });
      const cap = M.cyl(0.27, 0.16, { seg: 24 }).map(t => t.map(v => [v[0], v[1] + 0.93, v[2]]));
      const fins = []; for (let i = 0; i < 8; i++) { const a = i * PI / 4; M.box(0.07, 0.12, 0.18).forEach(t => fins.push(t.map(v => { const x = v[0] + 0.3, z = v[2]; return [x * Math.cos(a) - z * Math.sin(a), v[1] + 0.93, x * Math.sin(a) + z * Math.cos(a)]; }))); }
      h.add('cap', 'Drive cap (turbine fins)', cap.concat(fins), { rot: tilt, color: C.blue, anim: spin },
        'Compressed gas hits these fins to spin the rotor. The spinning rate νr appears in the spectrum as sidebands spaced exactly νr apart.');
      h.add('coil', 'RF solenoid coil', M.tube(E3.helix(0.36, 1.05, 9), 0.028, 6), { rot: tilt, color: C.gold, shiny: .8, glow: t => frac(t / 1.5) < 0.15 ? .5 : 0 },
        'Wound around the rotor axis. Used for cross-polarisation (¹H → ¹³C magnetisation transfer, boosting sensitivity) and high-power ¹H decoupling.');
      const arc = []; for (let i = 0; i <= 30; i++) { const a = PI / 2 + MA * i / 30; arc.push([1.45 * Math.cos(a), 1.45 * Math.sin(a), 0]); }
      h.add('angle', '54.74° magic angle', M.tube(arc, 0.025, 6), { color: '#db2777', labelAt: [-1.05, 1.25, 0] },
        'At θ = 54.74°, (3cos²θ − 1)/2 = 0. Interactions that scale with this term (CSA, dipolar, first-order quadrupolar) average to zero under fast spinning.');
      h.deco(M.tube([[0, 0, 0], [0, 1.45, 0]], 0.012, 5), { color: '#db2777', alpha: .7 });
      h.deco(M.tube([[0, 0, 0], E3.mv(E3.rotM(tilt), [0, 1.45, 0])], 0.012, 5), { color: '#db2777', alpha: .7 });
      h.add('gas', 'Bearing & drive gas', M.cyl(0.08, 0.9, { seg: 10 }), { pos: [0.8, -0.9, 0.5], rot: [0, 0, -0.6], color: '#94a3b8' },
        'Dry N₂ or air at a few bar. Bearing gas levitates the rotor; drive gas spins it. Variable-temperature gas can heat or cool the sample.');
      h.deco(M.cyl(1.0, 0.25, { seg: 32 }), { pos: [0, -1.75, 0], color: C.dark });
      h.deco(M.cyl(0.55, 0.35, { seg: 24 }), { pos: [0, -2.1, 0], color: C.dark });
      S.particles = t => {
        const out = [], m = E3.rotM(tilt);
        for (let i = 0; i < 14; i++) { const u = frac(t * 0.9 + i / 14); const p = E3.V.lerp([1.25, -1.35, 0.7], [0.45, 0.6, 0.15], u); out.push({ p, c: `rgba(148,163,184,${0.9 - u * 0.6})`, r: 0.035 }); }
        for (let i = 0; i < 12; i++) { const a = t * 9 + i * PI / 6, yy = -0.5 + (i % 4) * 0.33; out.push({ p: E3.mv(m, [0.24 * Math.cos(a), yy, 0.24 * Math.sin(a)]), c: '#ef4444', r: 0.025 }); }
        return out;
      };
    }
  });

  /* ======================= 3. FTIR ======================= */
  SCENES.push({
    id: 'ftir', name: 'FT-IR spectrometer', kicker: 'IR · Michelson interferometer',
    intro: 'An FT-IR does not scan wavelengths one at a time. A Michelson interferometer splits the broadband IR beam, bounces it off a fixed and a moving mirror and recombines it. The detector records an interferogram vs mirror position; a Fourier transform gives the whole spectrum at once.',
    cam: { yaw: -0.75, pitch: 0.62, dist: 9.5, target: [0, 0, 0.4] },
    tour: ['src', 'bs', 'fixed', 'moving', 'laser', 'sample', 'det'],
    build(S, cam) {
      const h = H(S, cam), M = h.M;
      h.deco(M.box(6.4, 0.16, 4.8), { pos: [0, -0.48, 0.4], color: '#dfe3ea', shiny: .1 });
      h.add('src', 'IR source (globar)', M.box(0.45, 0.55, 0.45), { pos: [-2.6, 0, 0], color: '#f59e0b', emissive: .25, glow: t => 0.15 * Math.sin(t * 3) + .1 },
        'A silicon-carbide rod heated to ~1200 °C glows across the mid-IR (4000–400 cm⁻¹) like a black body.');
      h.add('bs', 'Beamsplitter (KBr/Ge)', M.box(0.05, 0.7, 0.75), { rot: [0, PI / 4, 0], color: '#93c5fd', alpha: .75, shiny: 1 },
        'Germanium-coated KBr plate: transmits half the light and reflects half. (Glass would absorb IR, so optics are made of KBr, ZnSe or diamond.)');
      h.add('fixed', 'Fixed mirror', M.box(0.75, 0.7, 0.07), { pos: [0, 0, -1.7], color: '#e5e7eb', shiny: 1.2 },
        'Returns one half of the beam along a constant path length.');
      h.add('moving', 'Moving mirror', M.box(0.07, 0.7, 0.75), { pos: [1.7, 0, 0], color: '#e5e7eb', shiny: 1.2, anim: t => ({ pos: [0.18 * Math.sin(t * 1.6), 0, 0] }) },
        'Scans back and forth. When the two paths differ by a whole number of wavelengths, that wavelength interferes constructively — every wavelength is encoded as a different cosine in the interferogram.');
      h.deco(M.box(0.5, 0.25, 0.9), { pos: [2.15, -0.25, 0], color: C.dark });
      h.add('laser', 'HeNe reference laser', M.box(0.9, 0.22, 0.22), { pos: [-2.4, 0.38, 0.75], color: '#ef4444' },
        'A 632.8 nm laser shares the interferometer. Its fringes measure the mirror position extremely precisely — the reason FT-IR wavenumbers are so accurate (Connes advantage).');
      h.add('sample', 'Sample (ATR / KBr pellet)', M.cyl(0.28, 0.06, { seg: 24 }), { pos: [0, 0, 1.6], rot: [PI / 2, 0, 0], color: '#fefce8', shiny: .5 },
        'The modulated beam passes through (or reflects off, in ATR) the sample. Bonds absorb at their vibrational frequencies, removing those cosines from the interferogram.');
      h.deco(M.box(0.9, 0.12, 0.6), { pos: [0, -0.33, 1.6], color: '#9ca3af' });
      h.add('det', 'Detector (DTGS / MCT)', M.cyl(0.26, 0.45, { seg: 20 }), { pos: [0, 0, 2.75], rot: [PI / 2, 0, 0], color: '#6b7280' },
        'Records total intensity vs mirror position. DTGS works at room temperature; MCT is faster and more sensitive but must be cooled with liquid nitrogen.');
      const legs = [[[-2.35, 0, 0], [0, 0, 0]], [[0, 0, 0], [0, 0, -1.65]], [[0, 0, -1.65], [0, 0, 0]], [[0, 0, 0], [1.65, 0, 0]], [[1.65, 0, 0], [0, 0, 0]], [[0, 0, 0], [0, 0, 1.6]], [[0, 0, 1.6], [0, 0, 2.5]]];
      S.particles = t => {
        const out = [];
        legs.forEach((L, li) => { for (let i = 0; i < 6; i++) { const u = frac(t * 0.8 + i / 6); out.push({ p: E3.V.lerp(L[0], L[1], u), c: li > 4 ? '#f97316' : '#ef4444', r: 0.035, glow: true }); } });
        for (let i = 0; i < 6; i++) { const u = frac(t * 1.3 + i / 6); out.push({ p: E3.V.lerp([-1.95, 0.38, 0.75], [1.6, 0.38, 0.75], u), c: '#f43f5e', r: 0.02 }); }
        return out;
      };
    }
  });

  /* ======================= 4. LC-MS (ESI + quadrupole) ======================= */
  SCENES.push({
    id: 'esi', name: 'LC-MS: electrospray + quadrupole', kicker: 'Mass spec · ESI · Quadrupole',
    intro: 'Liquid from the HPLC is sprayed from a needle at several kV. Charged droplets evaporate until ions such as [M+H]⁺ or [M+Na]⁺ leave into the gas phase, are pulled into vacuum and pass a quadrupole that lets through only one m/z at a time.',
    cam: { yaw: -0.35, pitch: 0.38, dist: 11, target: [0, 0, 0] },
    tour: ['col', 'needle', 'source', 'cone', 'guide', 'quad', 'det', 'vac', 'turbo'],
    build(S, cam) {
      const h = H(S, cam), M = h.M, X = [0, 0, -PI / 2];
      h.ground(-1.7, 4.8);
      h.add('col', 'LC column', M.cyl(0.13, 1.5, { seg: 16 }), { pos: [-4.6, 1.0, 0], color: '#9ca3af' }, 'The HPLC separates the mixture first, so compounds reach the source one after another (see the Chromatography module).');
      h.deco(M.tube([[-4.6, 0.25, 0], [-4.6, 0, 0], [-3.9, 0, 0]], 0.03, 6), { color: '#64748b' });
      h.add('needle', 'ESI needle (+3–5 kV)', M.cyl(0.05, 0.9, { r2: 0.012, seg: 12 }), { pos: [-3.45, 0, 0], rot: X, color: '#d1d5db', shiny: 1 },
        'A high voltage at the capillary tip draws the liquid into a Taylor cone that sheds a fine mist of charged droplets. Nebuliser gas helps.');
      h.add('source', 'Ion source (atmospheric pressure)', M.box(1.9, 1.7, 1.7), { pos: [-3.0, 0, 0], color: '#c7d2fe', alpha: .13, double: true, labelOff: [0, 0.95, 0] },
        'Hot desolvation gas evaporates the droplets. As they shrink, charge density rises until ions are ejected (ion evaporation / charge residue). Soft: little fragmentation.');
      h.add('cone', 'Sampling cone', M.cyl(0.36, 0.35, { r2: 0.06, seg: 20 }), { pos: [-1.95, 0, 0], rot: X, color: '#b7bcc6', shiny: .7 },
        'A small orifice between atmosphere and the first vacuum stage. A voltage here can cause deliberate “in-source” fragmentation.');
      h.deco(M.cyl(0.28, 0.25, { r2: 0.05, seg: 20 }), { pos: [-1.4, 0, 0], rot: X, color: '#b7bcc6' });
      const guide = []; for (let i = 0; i < 6; i++) { const a = i * PI / 3; M.cyl(0.03, 1.3, { seg: 8 }).forEach(t => guide.push(t.map(v => [v[1] - 0.45, -v[0] + 0.16 * Math.cos(a), v[2] + 0.16 * Math.sin(a)]))); }
      h.add('guide', 'Ion guide (RF hexapole)', guide, { color: '#94a3b8' }, 'An RF-only multipole that focuses ions into a narrow beam while neutral gas is pumped away.');
      const quad = []; [[1, 1], [-1, -1], [1, -1], [-1, 1]].forEach(([a, b], i) => M.cyl(0.085, 2.4, { seg: 14 }).forEach(t => quad.push(t.map(v => [v[1] + 1.6, -v[0] + 0.21 * a, v[2] + 0.21 * b]))));
      h.add('quad', 'Quadrupole mass filter', quad, { color: '#a78bfa', shiny: .9, glow: t => 0.15 * Math.sin(t * 20) },
        'Four rods with DC + RF voltages. For a given setting only ions of one m/z have stable trajectories; all others spiral out and hit the rods. Scanning the voltages scans the spectrum.');
      h.add('det', 'Electron multiplier', M.cyl(0.3, 0.55, { r2: 0.08, seg: 18 }), { pos: [3.25, 0, 0], rot: [0, 0, PI / 2], color: '#f59e0b' },
        'Each arriving ion knocks out electrons that cascade into a measurable current — sensitive enough to count single ions.');
      h.add('vac', 'Vacuum chamber', M.cyl(0.75, 5.2, { inner: 0.7, ...h.cutX(2.2), seg: 36 }), { pos: [0.85, 0, 0], rot: X, color: '#cbd5e1', alpha: .35, double: true, labelOff: [0, 0.95, 0] },
        'Differentially pumped: ~1 mbar behind the cone down to ~10⁻⁵ mbar at the analyser, so ions travel without colliding with gas.');
      h.add('turbo', 'Turbomolecular pump', M.cyl(0.42, 0.7, { seg: 24 }), { pos: [1.4, -1.1, 0], color: '#6b7280' }, 'Spinning at ~1000 Hz, its blades knock gas molecules downward out of the analyser region.');
      S.particles = t => {
        const out = [];
        for (let i = 0; i < 26; i++) { const u = frac(t * 0.7 + rnd(i)); const sp = u * 0.35; out.push({ p: [-3.0 + u * 0.95, (rnd(i + 3) - .5) * sp, (rnd(i + 7) - .5) * sp], c: `rgba(59,130,246,${1 - u * 0.5})`, r: 0.05 * (1 - u * 0.7) }); }
        for (let i = 0; i < 26; i++) {
          const good = i % 3 !== 0, u = frac(t * 0.45 + i / 26); const x = -1.9 + u * 5.2;
          let r = 0.03, y = 0, z = 0;
          if (x > 0.4 && x < 2.8) { const s = (x - 0.4); const amp = good ? 0.06 : 0.04 + s * 0.12; y = amp * Math.sin(s * 14 + i); z = amp * Math.cos(s * 11 + i); if (!good && amp > 0.21) continue; }
          if (!good && x > 2.8) continue;
          out.push({ p: [x, y, z], c: good ? '#22c55e' : '#ef4444', r, glow: true });
        }
        return out;
      };
    }
  });

  /* ======================= 5. MALDI-TOF ======================= */
  SCENES.push({
    id: 'maldi', name: 'MALDI-TOF with reflectron', kicker: 'Mass spec · MALDI · Time-of-flight',
    intro: 'The analyte is co-crystallised with a UV-absorbing matrix. A laser pulse vaporises the matrix, which carries analyte ions into the gas phase. All ions get the same kinetic energy, so light ions fly faster: m/z is measured from the flight time.',
    cam: { yaw: -0.45, pitch: 0.42, dist: 11, target: [0.3, 0.2, 0.2] },
    tour: ['plate', 'laser', 'grid', 'tube', 'reflectron', 'det'],
    build(S, cam) {
      const h = H(S, cam), M = h.M, X = [0, 0, -PI / 2];
      h.ground(-1.4, 4.8);
      h.add('plate', 'Target plate', M.box(0.12, 1.3, 1.3), { pos: [-3.2, 0, 0], color: C.steel, shiny: .8 }, 'Stainless steel plate with spots of sample + matrix (e.g. CHCA, DHB, sinapinic acid). Great for peptides, proteins, polymers.');
      [[-0.35, 0.35, '#f472b6'], [0, 0, '#facc15'], [0.35, -0.3, '#60a5fa'], [-0.35, -0.3, '#34d399']].forEach(([y, z, c]) => h.deco(M.cyl(0.11, 0.02, { seg: 14 }), { pos: [-3.13, y, z], rot: [0, 0, PI / 2], color: c }));
      h.add('laser', 'UV laser (337 / 355 nm)', M.box(1.3, 0.35, 0.35), { pos: [-1.6, 1.9, 1.3], rot: [0, 0.5, -0.45], color: '#7c3aed' }, 'Nanosecond pulses of a nitrogen or Nd:YAG laser are absorbed by the matrix, not the analyte — that keeps the analyte intact (“soft” ionisation, mostly [M+H]⁺, singly charged).');
      const grids = []; [-2.75, -2.4].forEach(x => M.torus(0.45, 0.025).forEach(t => grids.push(t.map(v => [v[1] + x, -v[0], v[2]]))));
      h.add('grid', 'Extraction grids (20 kV)', grids, { color: '#64748b' }, 'Accelerate all ions to the same kinetic energy: ½mv² = zeU, so v ∝ √(z/m).');
      h.add('tube', 'Field-free flight tube', M.cyl(0.55, 5.6, { inner: 0.5, ...h.cutX(2.4), seg: 36 }), { pos: [0.6, 0, 0.1], rot: X, color: '#cbd5e1', alpha: .4, double: true, labelOff: [0, 0.9, 0] },
        'Ions drift for ~1–2 m. Flight time t = L·√(m / 2zeU): heavier ions arrive later. Microseconds of difference are resolved by fast electronics.');
      const refl = []; for (let i = 0; i < 7; i++) M.torus(0.5, 0.03).forEach(t => refl.push(t.map(v => [v[1] + 3.1 + i * 0.12, -v[0], v[2] + 0.1])));
      h.add('reflectron', 'Reflectron (ion mirror)', refl, { color: '#0f9488' }, 'A retarding field turns ions around. Faster ions of the same m/z penetrate deeper and travel further, so they catch up with slower ones → much better resolution.');
      h.add('det', 'Detector (microchannel plate)', M.cyl(0.24, 0.12, { seg: 20 }), { pos: [-2.1, 0, 0.62], rot: [0, 0, PI / 2], color: '#f59e0b' }, 'Records the arrival time of each ion packet; the time axis is calibrated to m/z with standards.');
      const out1 = [-3.1, 0, 0], turn = [3.7, 0, 0.32], det = [-2.05, 0, 0.62];
      S.particles = t => {
        const out = [], cyc = frac(t / 4);
        if (cyc < 0.06) for (let i = 0; i < 10; i++) out.push({ p: E3.V.lerp([-1.1, 1.65, 1.05], [-3.1, 0, 0], frac(cyc / 0.06 + i / 10)), c: '#a855f7', r: 0.04, glow: true });
        [[1, '#f472b6'], [1.7, '#facc15'], [2.6, '#60a5fa']].forEach(([m, c], k) => {
          const s = cyc - 0.06; if (s < 0) return; const u = s * 2.1 / Math.sqrt(m);
          for (let j = 0; j < 5; j++) { const uu = u - j * 0.012; if (uu < 0 || uu > 2) continue;
            const p = uu < 1 ? E3.V.lerp(out1, turn, uu) : E3.V.lerp(turn, det, uu - 1);
            out.push({ p: [p[0], p[1] + (j - 2) * 0.03, p[2]], c, r: 0.045, glow: true }); }
        });
        return out;
      };
    }
  });

  /* ======================= 6. GC-MS ======================= */
  SCENES.push({
    id: 'gcms', name: 'GC-MS', kicker: 'Gas chromatography · EI mass spec',
    intro: 'A volatile sample is vaporised in a hot injector and swept by helium through a long, thin capillary column in a temperature-programmed oven. Compounds elute by boiling point and polarity, then are ionised by electron impact (70 eV) for a library-searchable mass spectrum.',
    cam: { yaw: -0.4, pitch: 0.35, dist: 11.5, target: [0, 0.3, 0] },
    tour: ['gas', 'syringe', 'inj', 'oven', 'column', 'xfer', 'ei', 'mq', 'mdet'],
    build(S, cam) {
      const h = H(S, cam), M = h.M;
      h.ground(-1.3, 4.8);
      h.add('gas', 'Carrier gas (He)', M.cyl(0.32, 2.4, { seg: 20 }), { pos: [-4.4, -0.1, -0.6], color: '#16a34a' }, 'Helium (or hydrogen) flows at ~1 mL/min. It is inert and only carries the analytes — the “mobile phase” of GC.');
      h.deco(M.cyl(0.12, 0.3), { pos: [-4.4, 1.25, -0.6], color: C.steel });
      h.deco(M.tube([[-4.4, 1.4, -0.6], [-4.4, 1.9, -0.6], [-1.7, 1.9, 0], [-1.7, 1.75, 0]], 0.03, 6), { color: '#64748b' });
      h.add('syringe', 'Syringe (1 µL)', M.cyl(0.045, 0.9, { seg: 10 }), { pos: [-1.7, 2.6, 0], color: C.glass, alpha: .8, anim: t => ({ pos: [0, -0.25 * Math.max(0, Math.sin(t * 0.8)), 0] }) }, 'About 1 µL of dilute solution is injected through a rubber septum.');
      h.add('inj', 'Injector (250 °C)', M.cyl(0.24, 0.6, { seg: 18 }), { pos: [-1.7, 1.75, 0], color: '#9ca3af' }, 'Flash-vaporises the sample. In split mode most of the vapour is vented so the column is not overloaded; splitless is for trace analysis.');
      h.deco(M.cyl(0.18, 0.06, { seg: 16 }), { pos: [-1.7, 2.08, 0], color: '#ef4444' });
      h.add('oven', 'Column oven', M.box(3.2, 2.6, 2.4), { pos: [-1.3, 0.15, 0], color: '#fb923c', alpha: .14, double: true, labelOff: [0, 1.45, 0] }, 'A fan-forced oven ramps e.g. 40 → 300 °C at 10 °C/min. Low-boiling compounds come out first; ramping speeds up the late ones.');
      const coilRot = [PI / 2, 0, 0], coilPos = [-1.3, 0.15, 0];
      const coil = E3.spiral(0.45, 1.05, 9, 0, 420);
      h.add('column', 'Capillary column (30 m)', M.tube(coil, 0.022, 5), { rot: coilRot, pos: coilPos, color: C.gold, shiny: .5 }, 'Fused-silica tube, 0.25 mm wide, coated inside with a thin film (e.g. 5 % phenyl polysiloxane). Analytes partition between gas and film: more interaction = longer retention.');
      const xfer = [[0.3, 0.15, 0], [1.35, 0.15, 0]];
      h.add('xfer', 'Transfer line', M.tube(xfer, 0.05, 8), { color: '#94a3b8' }, 'Heated so analytes do not condense on their way into the vacuum of the MS.');
      h.add('ms', 'Mass spectrometer (vacuum)', M.box(2.6, 1.6, 1.4), { pos: [2.65, 0.15, 0], color: '#bae6fd', alpha: .16, double: true, labelOff: [0, 1, 0] }, 'High-vacuum housing containing ion source, mass analyser and detector.');
      h.add('ei', 'EI source (70 eV)', M.box(0.45, 0.45, 0.45), { pos: [1.65, 0.15, 0], color: '#ef4444', emissive: .1 }, 'A hot filament emits 70 eV electrons that knock an electron out of each molecule → M•⁺, which fragments reproducibly. The spectrum can be matched against the NIST library.');
      const quad = []; [[1, 1], [-1, -1], [1, -1], [-1, 1]].forEach(([a, b]) => M.cyl(0.05, 1.3, { seg: 10 }).forEach(t => quad.push(t.map(v => [v[1] + 2.75, -v[0] + 0.12 * a + 0.15, v[2] + 0.12 * b]))));
      h.add('mq', 'Quadrupole', quad, { color: '#a78bfa' }, 'Scans m/z 35–500 several times per second, so every chromatographic peak gets a full spectrum.');
      h.add('mdet', 'Detector', M.cyl(0.18, 0.3, { r2: 0.06, seg: 16 }), { pos: [3.7, 0.15, 0], rot: [0, 0, PI / 2], color: '#f59e0b' }, 'Electron multiplier. The total ion current vs time is the chromatogram (TIC).');
      const cpath = h.tf(coil, coilRot, coilPos), full = [[-1.7, 1.45, 0]].concat([...cpath].reverse()).concat(xfer);
      S.particles = t => {
        const out = [];
        [[0.11, '#3b82f6'], [0.075, '#ec4899'], [0.05, '#10b981']].forEach(([v, c], k) => {
          const u0 = frac(t * v * 0.5 + k * 0.07);
          for (let j = 0; j < 7; j++) { const u = u0 - j * 0.006 * (1 + u0 * 2); if (u < 0) continue;
            if (u < 0.97) out.push({ p: E3.pathAt(full, u), c, r: 0.04 });
            else { const s = (u - 0.97) / 0.03; out.push({ p: [1.7 + s * 2, 0.15 + (rnd(j + k) - .5) * 0.2 * s, (rnd(j * 3 + k) - .5) * 0.2 * s], c, r: 0.03 }); } }
        });
        return out;
      };
    }
  });

  /* ======================= 7. HPLC ======================= */
  SCENES.push({
    id: 'hplc', name: 'HPLC system', kicker: 'Liquid chromatography · UV/DAD',
    intro: 'A high-pressure pump pushes solvent through a column packed with tiny (2–5 µm) silica particles. Compounds are separated by how strongly they stick to the stationary phase (C18 in reversed phase) and are detected by UV absorbance as they leave.',
    cam: { yaw: -0.55, pitch: 0.28, dist: 11.5, target: [0.4, 0.3, 0] },
    tour: ['solA', 'solB', 'degas', 'pump', 'auto', 'colhplc', 'uv', 'waste'],
    build(S, cam) {
      const h = H(S, cam), M = h.M;
      h.ground(-2.25, 5);
      h.add('solA', 'Solvent A: water + 0.1 % HCOOH', M.cyl(0.27, 0.75, { seg: 20 }), { pos: [-0.5, 2.45, 0], color: '#93c5fd', alpha: .6 }, 'The polar (weak) solvent in reversed phase. Additives like formic acid or buffers control pH and peak shape.');
      h.add('solB', 'Solvent B: acetonitrile', M.cyl(0.27, 0.75, { seg: 20 }), { pos: [0.3, 2.45, 0], color: '#fde68a', alpha: .6 }, 'The organic (strong) solvent. Increasing %B in a gradient elutes more hydrophobic compounds.');
      const mod = (id, label, y, hgt, desc, col) => h.add(id, label, M.box(2.2, hgt - 0.05, 1.5), { pos: [0, y, 0], color: col || '#f1f3f6', shiny: .15, labelOff: [0, 0, 0.8] }, desc);
      mod('degas', 'Degasser', 1.85, 0.4, 'Removes dissolved air under vacuum — bubbles in the pump or detector cause noisy baselines.');
      mod('pump', 'Binary pump (up to 600 bar)', 1.1, 0.95, 'Two piston pumps mix A and B in any ratio (isocratic or gradient) at e.g. 0.5 mL/min against hundreds of bar of back-pressure.');
      h.deco(M.cyl(0.13, 0.25, { seg: 14 }), { pos: [0.7, 1.1, 0.8], rot: [PI / 2, 0, 0], color: C.steel, anim: t => ({ pos: [0, 0, 0.05 * Math.sin(t * 6)] }) });
      mod('auto', 'Autosampler', 0.1, 0.95, 'A needle draws a few µL from a vial and a 6-port valve switches it into the flowing solvent stream.');
      mod('cc', 'Column compartment (40 °C)', -0.75, 0.7, 'Keeps the column at constant temperature for reproducible retention times.', '#dde3ea');
      mod('uv', 'UV / diode-array detector', -1.65, 0.85, 'Light (190–600 nm) passes a tiny flow cell. Absorbance vs time = chromatogram; a diode array records the full UV spectrum of every peak.');
      h.add('colhplc', 'Column (C18, 150 × 4.6 mm)', M.cyl(0.15, 1.8, { seg: 18 }), { pos: [0.1, -0.75, 0.95], rot: [0, 0, -PI / 2], color: '#7dd3fc', alpha: .5, zBias: -0.3 }, 'Packed with silica bearing C18 chains. Shown transparent so you can watch the bands separate: hydrophobic compounds stick longer. Peaks also broaden as they travel.');
      h.add('waste', 'Waste', M.cyl(0.3, 0.6, { seg: 18 }), { pos: [1.85, -1.95, 0.2], color: '#a3a3a3', alpha: .7 }, 'Or — in LC-MS — the eluent goes on to the electrospray source of a mass spectrometer.');
      const tubing = [[-0.5, 2.1, 0.1], [-0.5, 1.95, 0.8], [-0.6, 1.1, 0.8], [-0.7, 0.2, 0.8], [-0.95, -0.75, 0.95], [1.0, -0.75, 0.95], [1.2, -1.65, 0.8], [1.7, -1.75, 0.5], [1.85, -1.65, 0.2]];
      h.deco(M.tube(tubing, 0.025, 5), { color: '#94a3b8' });
      S.particles = t => {
        const out = [];
        for (let i = 0; i < 24; i++) { const u = frac(t * 0.12 + i / 24); out.push({ p: E3.pathAt(tubing, u), c: '#60a5fa', r: 0.025 }); }
        [[0.33, '#ef4444'], [0.22, '#f59e0b'], [0.14, '#8b5cf6']].forEach(([v, c], k) => {
          const u = frac(t * v * 0.25);
          for (let j = 0; j < 9; j++) { const spread = 0.02 + u * 0.08; const x = -0.8 + u * 1.8 + (j - 4) * spread; if (x < -0.8 || x > 1.0) continue; out.push({ p: [x, -0.75 + (rnd(j + k) - .5) * 0.14, 0.95 + (rnd(j * 2 + k) - .5) * 0.12], c, r: 0.04 }); }
        });
        return out;
      };
    }
  });

  /* ======================= 8. EPR ======================= */
  SCENES.push({
    id: 'epr', name: 'CW EPR spectrometer', kicker: 'EPR / ESR · X-band',
    intro: 'EPR is the electron version of NMR: it detects unpaired electrons (radicals, transition-metal ions). The sample in a microwave cavity is irradiated at fixed frequency (~9.5 GHz) while an electromagnet sweeps the field; absorption occurs when hν = gμB·B.',
    cam: { yaw: -0.5, pitch: 0.38, dist: 10, target: [0, 0.4, 0] },
    tour: ['magnet', 'poles', 'cavity', 'sample', 'mod', 'guide', 'bridge'],
    build(S, cam) {
      const h = H(S, cam), M = h.M, X = [0, 0, -PI / 2];
      h.ground(-2.1, 4.6);
      const yoke = [].concat(
        M.box(0.6, 2.8, 1.5).map(t => t.map(v => [v[0] - 2.55, v[1] - 0.25, v[2]])),
        M.box(0.6, 2.8, 1.5).map(t => t.map(v => [v[0] + 2.55, v[1] - 0.25, v[2]])),
        M.box(5.7, 0.55, 1.5).map(t => t.map(v => [v[0], v[1] - 1.6, v[2]])));
      h.add('magnet', 'Electromagnet yoke', yoke, { color: '#475569' }, 'An iron yoke guides the flux. Unlike NMR magnets, the field is swept (e.g. 330–360 mT) by changing the coil current.');
      const coils = [].concat(M.cyl(1.0, 0.75, { inner: 0.78, seg: 28 }).map(t => t.map(v => [v[1] - 1.75, -v[0], v[2]])), M.cyl(1.0, 0.75, { inner: 0.78, seg: 28 }).map(t => t.map(v => [v[1] + 1.75, -v[0], v[2]])));
      h.add('coils', 'Magnet coils', coils, { color: C.copper, glow: t => 0.1 * Math.sin(t) }, 'Water-cooled copper windings. A field controller (Hall probe) sets and sweeps B.');
      const poles = [].concat(M.cyl(0.72, 1.3, { seg: 28 }).map(t => t.map(v => [v[1] - 1.45, -v[0], v[2]])), M.cyl(0.72, 1.3, { seg: 28 }).map(t => t.map(v => [v[1] + 1.45, -v[0], v[2]])));
      h.add('poles', 'Pole pieces', poles, { color: '#94a3b8', shiny: .7 }, 'Shape a homogeneous horizontal field B across the gap where the cavity sits.');
      h.add('cavity', 'Resonant cavity', M.box(0.48, 0.62, 0.5), { color: C.gold, shiny: .9 }, 'A metal box (TE₁₀₂ mode) that stores microwave energy; the sample sits where the magnetic component is maximal. When spins absorb, the cavity reflects more power to the bridge.');
      h.add('sample', 'Sample tube (quartz)', M.cyl(0.04, 2.2, { seg: 10 }), { pos: [0, 0.75, -0.02], color: C.glass, alpha: .65, zBias: -0.2 }, 'Quartz (no paramagnetic impurities). Often frozen in liquid N₂ / He for metal complexes; room-temperature solutions use flat cells to limit water absorption.');
      const mod = [].concat(M.torus(0.3, 0.03).map(t => t.map(v => [v[1] - 0.33, -v[0], v[2]])), M.torus(0.3, 0.03).map(t => t.map(v => [v[1] + 0.33, -v[0], v[2]])));
      h.add('mod', 'Modulation coils (100 kHz)', mod, { color: '#e11d48' }, 'Add a small oscillating field. Lock-in detection at 100 kHz gives great sensitivity — and is why EPR spectra are shown as the first derivative.');
      const wg = [[0, 0, 0.25], [0, 0, 0.85], [0, 2.25, 0.85]];
      h.add('guide', 'Waveguide', M.tube(wg, 0.12, 4), { color: '#cbd5e1', shiny: .6 }, 'A rectangular metal pipe that carries the microwaves between bridge and cavity.');
      h.add('bridge', 'Microwave bridge (~9.5 GHz)', M.box(1.8, 0.8, 1.2), { pos: [0, 2.7, 0.85], color: C.panel }, 'Contains the microwave source (Gunn diode), attenuator, circulator and detector diode. X-band ≈ 9.5 GHz; Q-band ≈ 34 GHz gives better g-resolution.');
      S.particles = t => {
        const out = [];
        for (let i = 0; i < 16; i++) { const u = frac(-t * 0.35 + i / 16); const p = E3.pathAt(wg.slice().reverse(), u); out.push({ p: [p[0] + 0.07 * Math.sin(u * 40 - t * 8), p[1], p[2]], c: '#a855f7', r: 0.03, glow: true }); }
        for (let i = 0; i < 6; i++) { const a = t * 3 + i; out.push({ p: [0.05 * Math.cos(a), -0.15 + i * 0.06, 0.05 * Math.sin(a)], c: '#22d3ee', r: 0.022 }); }
        return out;
      };
    }
  });


  /* ====================================================================== */
  /* ======================= LAB EQUIPMENT ================================= */
  const GL = { color: '#cfe8ff', alpha: .38, double: true, shiny: 1.1 };
  function flask(M, r, neckR, neckH) { // round-bottom flask centred at sphere centre
    return M.sphere(r, 18).concat(M.cyl(neckR, neckH, { seg: 14, caps: false }).map(t => t.map(v => [v[0], v[1] + r * 0.92 + neckH / 2, v[2]])));
  }
  function stand(h, M, x, z, y0, armY, armLen) {
    const t = [].concat(M.box(1.3, 0.08, 0.8).map(q => q.map(v => [v[0] + x, v[1] + y0, v[2] + z])), M.cyl(0.035, h, { seg: 10 }).map(q => q.map(v => [v[0] + x - 0.45, v[1] + y0 + h / 2, v[2] + z])));
    (armY || []).forEach(ay => M.box(armLen || 0.9, 0.05, 0.05).forEach(q => t.push(q.map(v => [v[0] + x - 0.45 + (armLen || 0.9) / 2, v[1] + ay, v[2] + z]))));
    return t;
  }

  SCENES.push({
    id: 'hood', cat: 'lab', name: 'Fume hood', kicker: 'Lab · ventilation & safety',
    intro: 'A fume hood pulls room air in through the open front and sends it out through the roof, keeping vapours away from your breathing zone. It only protects you if the sash is low, the airflow is on, and you work well inside the cabinet.',
    cam: { yaw: -0.55, pitch: 0.18, dist: 10.5, target: [0, 0.6, 0] },
    tour: ['sash', 'face', 'baffle', 'duct', 'monitor', 'surface', 'cabinet', 'setup'],
    build(S, cam) {
      const h = H(S, cam), M = h.M; h.ground(-1.6, 4.2);
      const W = 3.6, D = 1.6, Hh = 2.4, y0 = 0.1;
      const shell = [].concat(
        M.box(0.12, Hh, D).map(t => t.map(v => [v[0] - W / 2, v[1] + y0 + Hh / 2, v[2]])), M.box(0.12, Hh, D).map(t => t.map(v => [v[0] + W / 2, v[1] + y0 + Hh / 2, v[2]])),
        M.box(W + 0.12, 0.5, D).map(t => t.map(v => [v[0], v[1] + y0 + Hh + 0.25, v[2]])), M.box(W, Hh, 0.08).map(t => t.map(v => [v[0], v[1] + y0 + Hh / 2, v[2] - D / 2])));
      h.add('frame', 'Hood cabinet', shell, { color: '#e8eaee', shiny: .2, labelAt: [-W / 2, y0 + Hh, D / 2] }, 'Chemically resistant enclosure. Never store bottles permanently in the hood — they disturb the airflow.');
      h.add('baffle', 'Rear baffles & slots', M.box(W - 0.3, Hh - 0.3, 0.04), { pos: [0, y0 + Hh / 2, -D / 2 + 0.18], color: '#9aa3b2' }, 'Slots at the top, middle and bottom of the back panel draw off both light and heavy vapours evenly. Don’t block them.');
      h.add('duct', 'Exhaust duct & fan', M.cyl(0.35, 1.4, { seg: 24 }), { pos: [0, y0 + Hh + 1.2, -0.3], color: '#b8bfc9', shiny: .6 }, 'A roof fan exhausts the air outside (or through filters). The whole building ventilation is balanced around it.');
      h.add('sash', 'Sash (safety glass)', M.box(W - 0.15, 1.3, 0.05), { pos: [0, 0, D / 2 + 0.03], color: '#bfe3ff', alpha: .32, double: true, shiny: 1.4, anim: t => ({ pos: [0, y0 + 1.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.5)), 0] }) },
        'Your shield against splashes and explosions. Keep it as low as practical — below chin height, at the marked working height — and close it when you walk away.');
      h.add('surface', 'Work surface (recessed)', M.box(W, 0.1, D), { pos: [0, y0 + 0.05, 0], color: '#2f3a4b', shiny: .4 }, 'A lipped, chemical-resistant surface contains spills. Work at least 15 cm behind the sash line.');
      h.add('cabinet', 'Ventilated solvent cabinet', M.box(W + 0.12, 1.55, D), { pos: [0, -0.78, 0], color: '#d9dde4' }, 'Base cabinets for flammable solvents or acids/bases — stored separately and vented.');
      h.add('monitor', 'Airflow monitor', M.box(0.3, 0.38, 0.1), { pos: [W / 2 - 0.05, y0 + 1.6, D / 2 + 0.06], color: '#1f2937', glow: t => 0 }, 'Displays face velocity (typically 0.4–0.5 m/s) and alarms if airflow drops. Check it before you start.');
      h.deco(M.box(0.12, 0.08, 0.02), { pos: [W / 2 - 0.05, y0 + 1.65, D / 2 + 0.12], color: '#22c55e', emissive: .6 });
      // simple setup inside
      h.add('setup', 'Reaction set-up', stand(1.6, M, 0.3, -0.2, y0 + 0.12, [y0 + 0.9, y0 + 1.5]).concat(flask(M, 0.22, 0.06, 0.3).map(t => t.map(v => [v[0] - 0.15, v[1] + y0 + 0.75, v[2] - 0.2]))), { color: '#94a3b8', labelAt: [-0.15, y0 + 0.8, -0.2] },
        'Clamp everything to the frame or a stand; keep the set-up and sources of ignition well inside the hood.');
      h.add('face', 'Face opening (air in)', M.box(W - 0.3, 0.02, 0.02), { pos: [0, y0 + 0.9, D / 2 + 0.25], color: '#38bdf8', alpha: 0.01, labelAt: [-1.1, y0 + 0.7, D / 2 + 0.2] }, 'Room air enters across the whole opening and sweeps vapours to the back. Fast movements and people walking past create turbulence that can pull fumes out.');
      S.particles = t => {
        const out = [];
        for (let i = 0; i < 60; i++) {
          const u = frac(t * 0.25 + rnd(i)), x = (rnd(i + 9) - 0.5) * (W - 0.5), yy = y0 + 0.3 + rnd(i + 3) * 1.4;
          let p;
          if (u < 0.5) p = [x, yy, D / 2 + 0.6 - u * 2 * (D - 0.1)];
          else { const w = (u - 0.5) / 0.5; p = [x * (1 - w), yy + w * (y0 + Hh + 1.6 - yy), -D / 2 + 0.3 + w * 0.1]; }
          out.push({ p, c: 'rgba(56,189,248,.55)', r: 0.028 });
        }
        return out;
      };
    }
  });

  SCENES.push({
    id: 'rotavap', cat: 'lab', name: 'Rotary evaporator', kicker: 'Lab · solvent removal',
    intro: 'A rotavap removes solvent quickly and gently: reduced pressure lowers the boiling point, the spinning flask spreads the solution into a thin film with a large surface, and a cold condenser collects the vapour.',
    cam: { yaw: -0.5, pitch: 0.25, dist: 9.5, target: [0.3, 0.6, 0] },
    tour: ['flask', 'bath', 'motor', 'duct', 'condenser', 'receiver', 'pump', 'lift'],
    build(S, cam) {
      const h = H(S, cam), M = h.M; h.ground(-1.25, 3.8);
      const tilt = [0, 0, -0.65];
      h.add('bath', 'Heating bath', M.cyl(0.85, 0.6, { inner: 0.78, seg: 32 }), { pos: [-1.4, -0.9, 0], color: '#cbd5e1' }, 'Water (or oil) bath heats the flask. Rule of thumb (“20/40/60”): bath ~20 °C above the solvent’s boiling point at the working pressure, condenser ≥20 °C below.');
      h.deco(M.cyl(0.78, 0.45, { seg: 32 }), { pos: [-1.4, -0.95, 0], color: '#60a5fa', alpha: .45 });
      const spin = t => ({ rot: [0, t * 3, 0] });
      h.add('flask', 'Evaporating flask', flask(M, 0.45, 0.09, 0.5), { pos: [-1.25, -0.55, 0], rot: tilt, ...GL, color: '#d7ecff', anim: t => ({ rot: [0, t * 3, 0] }), labelAt: [-1.45, -0.4, 0.4] }, 'Never fill more than half. Rotation creates a thin film inside the warm flask — faster evaporation, no bumping. A bump trap between flask and duct catches splashes.');
      h.deco(M.sphere(0.4, 14), { pos: [-1.25, -0.6, 0], color: '#facc15', alpha: .5 });
      h.add('duct', 'Vapour duct (rotating)', M.cyl(0.07, 1.3, { seg: 12 }), { pos: [-0.65, 0.05, 0], rot: tilt, ...GL, color: '#d7ecff' }, 'Hollow glass shaft that turns with the flask and carries vapour into the condenser through a vacuum seal.');
      h.add('motor', 'Drive motor & vacuum seal', M.box(0.6, 0.45, 0.5), { pos: [-0.25, 0.42, 0], rot: tilt, color: '#334155' }, 'Spins the flask (50–250 rpm) and holds the PTFE vacuum seal. Hand-tighten the clip; grease nothing that touches vapour.');
      h.add('condenser', 'Condenser (cooling coil)', M.cyl(0.32, 1.8, { seg: 22, caps: false }), { pos: [0.4, 1.35, 0], ...GL, color: '#d7ecff' }, 'Coolant (chiller at −10 to 5 °C, or dry ice in a cold-finger) flows through the coil; vapour condenses and drips into the receiving flask.');
      h.deco(M.tube(E3.helix(0.2, 1.4, 9), 0.03, 6), { pos: [0.4, 1.35, 0], color: '#c8743a' });
      h.add('receiver', 'Receiving flask', flask(M, 0.38, 0.08, 0.3), { pos: [0.4, -0.05, 0], ...GL, color: '#d7ecff' }, 'Collects the distilled solvent — empty it before it is half full and never mix incompatible solvents in the waste.');
      h.deco(M.cyl(0.33, 0.15, { seg: 20 }), { pos: [0.4, -0.25, 0], color: '#93c5fd', alpha: .6 });
      h.add('pump', 'Vacuum pump & controller', M.box(0.9, 0.7, 0.7), { pos: [2.0, -0.9, 0.2], color: '#475569' }, 'A diaphragm pump with controller sets the pressure (e.g. 240 mbar for EtOAc at 40 °C bath). Lower pressure → lower boiling point, but watch for foaming and bumping.');
      h.deco(M.tube([[0.75, 2.1, 0], [1.4, 2.1, 0], [2.0, 1.2, 0.2], [2.0, -0.55, 0.2]], 0.04, 6), { color: '#1f2937' });
      h.add('lift', 'Lift & stand', M.box(0.5, 2.6, 0.5), { pos: [0.95, 0.05, -0.45], color: '#e2e8f0' }, 'Raises the flask out of the bath — do it first in an emergency (bumping, power cut).');
      const duct = [[-1.0, -0.35, 0], [-0.3, 0.35, 0], [0.25, 0.75, 0], [0.4, 1.0, 0]];
      S.particles = t => {
        const out = [];
        for (let i = 0; i < 14; i++) { const u = frac(t * 0.35 + i / 14); out.push({ p: E3.pathAt(duct, u), c: 'rgba(250,204,21,.7)', r: 0.03 }); }
        for (let i = 0; i < 8; i++) { const u = frac(t * 0.6 + i / 8); out.push({ p: [0.4 + 0.15 * Math.sin(i * 2), 1.9 - u * 1.85, 0.12 * Math.cos(i * 2)], c: '#60a5fa', r: 0.032 }); }
        return out;
      };
    }
  });

  SCENES.push({
    id: 'filter', cat: 'lab', name: 'Vacuum filtration (Büchner)', kicker: 'Lab · isolating solids',
    intro: 'Suction through a Büchner funnel separates a solid product from its mother liquor quickly. The filter flask catches the filtrate; a trap protects the vacuum line.',
    cam: { yaw: -0.5, pitch: 0.25, dist: 8, target: [0.3, 0.4, 0] },
    tour: ['buchner', 'paper', 'cake', 'adapter', 'flaskf', 'hose', 'trap'],
    build(S, cam) {
      const h = H(S, cam), M = h.M; h.ground(-1.25, 3.2);
      h.add('flaskf', 'Filter flask (side-arm)', M.cyl(0.75, 1.1, { r2: 0.18, seg: 26 }).concat(M.cyl(0.18, 0.45, { seg: 16, caps: false }).map(t => t.map(v => [v[0], v[1] + 0.78, v[2]]))), { pos: [0, -0.65, 0], ...GL, color: '#d7ecff' }, 'Thick-walled Erlenmeyer rated for vacuum (ordinary flasks can implode). Clamp it — it is top-heavy with a funnel on.');
      h.deco(M.cyl(0.62, 0.25, { r2: 0.55, seg: 24 }), { pos: [0, -1.05, 0], color: '#fde68a', alpha: .55 });
      h.add('hose', 'Side arm & vacuum hose', M.tube([[0.15, 0.45, 0], [0.6, 0.45, 0], [1.4, 0.2, 0], [2.0, -0.2, 0]], 0.06, 8), { color: '#7f1d1d' }, 'Heavy-walled tubing that does not collapse under vacuum.');
      h.add('trap', 'Trap / vacuum source', M.cyl(0.3, 0.9, { seg: 18 }), { pos: [2.1, -0.75, 0], ...GL, color: '#d7ecff' }, 'A trap flask stops filtrate being sucked into the pump or water aspirator; release vacuum here before turning off the pump to avoid suck-back.');
      h.add('adapter', 'Rubber adapter / cone', M.cyl(0.24, 0.18, { r2: 0.32, seg: 18 }), { pos: [0, 0.55, 0], color: '#1f2937' }, 'Seals the funnel to the flask so suction pulls through the filter.');
      h.add('buchner', 'Büchner funnel', M.cyl(0.6, 0.55, { inner: 0.54, seg: 30 }).concat(M.cyl(0.6, 0.25, { r2: 0.6, seg: 30 }).map(t => t.map(v => [v[0], v[1] - 0.38, v[2]])), M.cyl(0.07, 0.6, { seg: 12 }).map(t => t.map(v => [v[0], v[1] - 0.75, v[2]]))), { pos: [0, 1.35, 0], color: '#f8fafc', shiny: .7 },
        'Porcelain or glass funnel with a perforated plate. Choose a size where the cake is 0.5–2 cm deep.');
      h.add('paper', 'Filter paper', M.cyl(0.54, 0.015, { seg: 30 }), { pos: [0, 1.1, 0], color: '#fffbeb' }, 'Must cover all the holes but lie flat (not up the walls). Wet it with solvent first so it seals.');
      h.add('cake', 'Filter cake (product)', M.cyl(0.53, 0.14, { seg: 30 }), { pos: [0, 1.19, 0], color: '#facc15', shiny: .1 }, 'Wash with small portions of cold solvent, then pull air through to dry. Break the vacuum before adding wash solvent so it soaks the cake evenly.');
      h.add('stand', 'Clamp & stand', stand(2.4, M, -0.9, 0, -1.2, [0.2]), { color: '#94a3b8' }, 'Always clamp the filter flask.');
      S.particles = t => { const out = []; for (let i = 0; i < 10; i++) { const u = frac(t * 0.9 + i / 10); out.push({ p: [0, 0.6 - u * 1.4, 0], c: '#f59e0b', r: 0.035 }); } return out; };
    }
  });

  SCENES.push({
    id: 'schlenk', cat: 'lab', name: 'Schlenk line', kicker: 'Lab · air-free technique',
    intro: 'A Schlenk line is a double manifold: one glass tube is connected to vacuum, the other to dry nitrogen or argon. Two-way taps switch each port between them, so you can evacuate and refill flasks to handle air- and moisture-sensitive reagents.',
    cam: { yaw: -0.45, pitch: 0.28, dist: 8.5, target: [0, 0.6, 0] },
    tour: ['vacline', 'gasline', 'taps', 'sflask', 'trap', 'pump', 'bubbler'],
    build(S, cam) {
      const h = H(S, cam), M = h.M, X = [0, 0, -PI / 2]; h.ground(-1.6, 5);
      h.add('vacline', 'Vacuum manifold', M.cyl(0.09, 4.2, { seg: 16 }), { pos: [0, 1.6, -0.12], rot: X, ...GL, color: '#bfe3ff', alpha: .55 }, 'Connected through the cold trap to a rotary-vane pump (~10⁻² mbar).');
      h.add('gasline', 'Inert gas manifold (N₂ / Ar)', M.cyl(0.09, 4.2, { seg: 16 }), { pos: [0, 1.85, 0.12], rot: X, ...GL, color: '#bbf7d0', alpha: .55 }, 'Dry nitrogen or argon at slight over-pressure; the excess escapes through the oil bubbler.');
      const taps = []; for (let i = 0; i < 5; i++) { const x = -1.6 + i * 0.8; M.cyl(0.07, 0.5, { seg: 12 }).forEach(t => taps.push(t.map(v => [v[0] + x, v[1] + 1.72, v[2]]))); M.box(0.32, 0.06, 0.06).forEach(t => taps.push(t.map(v => [v[0] + x, v[1] + 1.72, v[2] + 0.12]))); }
      h.add('taps', 'Two-way taps', taps, { color: '#e2e8f0', shiny: .9 }, 'Each port can be switched to vacuum, to gas, or closed. Turn slowly when opening a flask to vacuum to avoid bumping solids.');
      h.add('sflask', 'Schlenk flask', flask(M, 0.35, 0.07, 0.4).concat(M.tube([[0.08, 0.55, 0], [0.35, 0.65, 0]], 0.035, 6)), { pos: [-0.8, 0.0, 0.6], ...GL, color: '#d7ecff' }, 'Round-bottom flask with a side-arm tap. Standard cycle: evacuate → refill with N₂, three times, then add reagents under positive gas flow or by cannula.');
      h.deco(M.tube([[-0.45, 0.65, 0.6], [-0.4, 1.0, 0.5], [-0.8, 1.45, 0.05]], 0.03, 6), { color: '#7f1d1d' });
      h.add('trap', 'Cold trap (liquid N₂)', M.cyl(0.32, 1.1, { seg: 20 }), { pos: [2.6, 0.6, 0], color: '#cbd5e1', shiny: .6 }, 'A Dewar of liquid nitrogen around a glass trap condenses solvent vapours before they reach the pump. Never leave the trap cold and open to air — liquid oxygen (pale blue) can condense: an explosion hazard.');
      h.add('pump', 'Vacuum pump', M.box(1.0, 0.6, 0.6), { pos: [2.6, -1.2, 0], color: '#334155' }, 'Rotary-vane oil pump. Exhaust into the hood.');
      h.deco(M.tube([[2.1, 1.6, -0.12], [2.6, 1.6, 0], [2.6, 1.2, 0]], 0.04, 6), { color: '#94a3b8' });
      h.deco(M.tube([[2.6, 0.05, 0], [2.6, -0.9, 0]], 0.04, 6), { color: '#1f2937' });
      h.add('bubbler', 'Oil bubbler', M.cyl(0.14, 0.55, { seg: 14 }), { pos: [-2.5, 1.55, 0.12], ...GL, color: '#fef3c7', alpha: .6 }, 'Shows gas is flowing and prevents air flowing back. Watch it when you open the gas tap — oil must not be sucked back into the line.');
      S.particles = t => { const out = []; for (let i = 0; i < 6; i++) { const u = frac(t * 0.8 + i / 6); out.push({ p: [-2.5, 1.35 + u * 0.45, 0.12], c: 'rgba(255,255,255,.85)', r: 0.03 }); }
        for (let i = 0; i < 14; i++) { const u = frac(t * 0.3 + i / 14); out.push({ p: [-2 + u * 4, 1.85, 0.12], c: 'rgba(34,197,94,.7)', r: 0.022 }); } return out; };
    }
  });

  SCENES.push({
    id: 'reflux', cat: 'lab', name: 'Reflux set-up', kicker: 'Lab · heating a reaction',
    intro: 'Heating under reflux keeps a reaction at the solvent’s boiling point for hours without losing solvent: vapour rises, condenses on the cold inner wall of the condenser and drips back into the flask.',
    cam: { yaw: -0.5, pitch: 0.2, dist: 8.5, target: [0, 0.6, 0] },
    tour: ['rbf', 'stirbar', 'bath', 'hotplate', 'cond', 'water', 'top'],
    build(S, cam) {
      const h = H(S, cam), M = h.M; h.ground(-1.35, 3.2);
      h.add('hotplate', 'Stirrer hotplate', M.box(1.2, 0.35, 1.2), { pos: [0, -1.15, 0], color: '#e2e8f0' }, 'Heats the bath and drives the magnetic stir bar. Use a thermocouple in the bath for temperature control.');
      h.add('bath', 'Oil bath / heating block', M.cyl(0.62, 0.55, { inner: 0.56, seg: 28 }), { pos: [0, -0.72, 0], color: '#94a3b8' }, 'Set ~10–20 °C above the solvent’s boiling point. Aluminium heating blocks avoid hot-oil spills.');
      h.deco(M.cyl(0.56, 0.4, { seg: 28 }), { pos: [0, -0.78, 0], color: '#fcd34d', alpha: .45 });
      h.add('rbf', 'Round-bottom flask', flask(M, 0.42, 0.1, 0.35), { pos: [0, -0.5, 0], ...GL, color: '#d7ecff' }, 'Fill to at most half. Add boiling chips or stir to prevent bumping. Clamp at the neck.');
      h.deco(M.sphere(0.38, 14).filter(t => t.every(v => v[1] < 0)), { pos: [0, -0.5, 0], color: '#a78bfa', alpha: .55 });
      h.add('stirbar', 'Stir bar', M.cyl(0.035, 0.32, { seg: 8 }), { pos: [0, -0.85, 0], rot: [0, 0, PI / 2], color: '#f8fafc', anim: t => ({ rot: [t * 8, 0, 0] }) }, 'PTFE-coated magnet; even stirring = even heating and no bumping.');
      h.add('cond', 'Reflux condenser', M.cyl(0.17, 1.7, { seg: 18 }).concat(M.cyl(0.07, 1.8, { seg: 12 })), { pos: [0, 1.15, 0], ...GL, color: '#d7ecff' }, 'Coolant flows in the outer jacket. Vapour condenses on the inner tube and runs back down. The “reflux ring” should stay in the lower third.');
      h.add('water', 'Water in (bottom) → out (top)', M.tube([[0.15, 0.45, 0], [0.6, 0.45, 0], [1.1, -0.2, 0], [1.4, -1.3, 0]], 0.04, 6).concat(M.tube([[0.15, 1.85, 0], [0.7, 1.85, 0], [1.25, 1.2, 0], [1.6, -1.3, 0]], 0.04, 6)), { color: '#2563eb' }, 'Always in at the bottom, out at the top, so the jacket stays full. Secure hoses with clips — a burst hose floods the lab.');
      h.add('top', 'Drying tube / N₂ inlet', M.cyl(0.06, 0.4, { seg: 10 }), { pos: [0, 2.2, 0], color: '#f1f5f9' }, 'Keep the system open to inert gas or a drying tube — never heat a closed system.');
      h.deco(stand(3.4, M, -0.7, 0, -1.33, [0.0, 1.2]), { color: '#94a3b8' });
      S.particles = t => { const out = []; for (let i = 0; i < 12; i++) { const u = frac(t * 0.5 + i / 12); const up = u < 0.5; out.push({ p: [up ? 0.02 : -0.03, up ? -0.2 + u * 2 * 1.0 : 0.8 - (u - 0.5) * 2 * 1.0, 0], c: up ? 'rgba(167,139,250,.7)' : '#60a5fa', r: 0.03 }); }
        for (let i = 0; i < 10; i++) { const u = frac(t * 0.4 + i / 10); out.push({ p: E3.pathAt([[1.4, -1.3, 0], [1.1, -0.2, 0], [0.6, 0.45, 0], [0.15, 0.45, 0]], u), c: '#3b82f6', r: 0.03 }); } return out; };
    }
  });

  SCENES.push({
    id: 'sep', cat: 'lab', name: 'Separatory funnel (extraction)', kicker: 'Lab · work-up',
    intro: 'Liquid–liquid extraction moves your product between two immiscible layers. Shake, vent, let the layers separate, then drain the lower layer through the stopcock.',
    cam: { yaw: -0.4, pitch: 0.2, dist: 7.5, target: [0, 0.5, 0] },
    tour: ['funnel', 'org', 'aq', 'stopcock', 'stopper', 'collect'],
    build(S, cam) {
      const h = H(S, cam), M = h.M; h.ground(-1.35, 2.8);
      h.add('funnel', 'Separatory funnel', M.cyl(0.06, 1.2, { r2: 0.48, seg: 26, caps: false }).concat(M.sphere(0.48, 18).filter(t => t.every(v => v[1] >= -0.01)).map(t => t.map(v => [v[0], v[1] + 0.6, v[2]]))), { pos: [0, 0.9, 0], ...GL, color: '#d7ecff' }, 'Pear-shaped so the interface narrows as you drain — easy to stop exactly at the boundary.');
      h.add('aq', 'Lower layer (aqueous here)', M.cyl(0.07, 0.6, { r2: 0.28, seg: 22 }), { pos: [0, 0.6, 0], color: '#60a5fa', alpha: .7 }, 'Which layer is on the bottom depends on density: water (1.0) is below EtOAc (0.90) or ether (0.71), but above CH₂Cl₂ (1.33) or CHCl₃ (1.49). If unsure, add a drop of water and watch.');
      h.add('org', 'Upper layer (organic, e.g. EtOAc)', M.cyl(0.28, 0.55, { r2: 0.43, seg: 22 }), { pos: [0, 1.18, 0], color: '#fbbf24', alpha: .65 }, 'Collect, wash (water, brine), dry over MgSO₄ or Na₂SO₄, filter and evaporate on the rotavap.');
      h.add('stopcock', 'Stopcock', M.cyl(0.05, 0.3, { seg: 10 }).map(t => t.map(v => [v[1], v[0], v[2]])).concat(M.cyl(0.03, 0.5, { seg: 8 })), { pos: [0, 0.05, 0], color: '#e2e8f0', double: true }, 'PTFE stopcock. Drain the lower layer slowly; close as the interface reaches the stem.');
      h.add('stopper', 'Stopper — vent often!', M.cyl(0.09, 0.15, { seg: 12 }), { pos: [0, 2.0, 0], color: '#e2e8f0' }, 'Invert and open the stopcock to release pressure after every few shakes — especially with ether or NaHCO₃ (CO₂!). Point it into the hood, away from people.');
      h.add('collect', 'Erlenmeyer (lower layer)', M.cyl(0.45, 0.75, { r2: 0.14, seg: 22 }), { pos: [0, -0.95, 0], ...GL, color: '#d7ecff' }, 'Label every flask — never discard any layer until you have your product.');
      h.deco(stand(3.3, M, -0.7, 0, -1.33, [1.35]), { color: '#94a3b8' });
      h.deco(M.torus(0.45, 0.025), { pos: [0, 1.35, 0], color: '#94a3b8' });
      S.particles = t => { const out = []; for (let i = 0; i < 6; i++) { const u = frac(t * 0.9 + i / 6); out.push({ p: [0, -0.2 - u * 0.75, 0], c: '#60a5fa', r: 0.03 }); } return out; };
    }
  });

  /* ======================= ELECTROCHEMISTRY ======================= */
  SCENES.push({
    id: 'cvcell', cat: 'ec', name: 'Cyclic voltammetry cell', kicker: 'Electrochemistry · three-electrode set-up',
    intro: 'A potentiostat controls the potential of the working electrode against a reference electrode while current flows through a counter electrode. Sweep the potential and record current: that is a cyclic voltammogram.',
    cam: { yaw: -0.5, pitch: 0.28, dist: 8, target: [0.6, 0.2, 0] },
    tour: ['we', 're', 'ce', 'cell', 'purge', 'pstat'],
    build(S, cam) {
      const h = H(S, cam), M = h.M; h.ground(-1.25, 3.5);
      h.add('cell', 'Glass cell + electrolyte', M.cyl(0.6, 1.3, { seg: 28, caps: false }), { pos: [0, -0.5, 0], ...GL, color: '#d7ecff' }, '~5 mL of solvent with 0.1 M supporting electrolyte (e.g. Bu₄NPF₆ in MeCN) to carry current, plus ~1 mM analyte.');
      h.deco(M.cyl(0.57, 1.0, { seg: 28 }), { pos: [0, -0.65, 0], color: '#fde68a', alpha: .35 });
      h.deco(M.cyl(0.66, 0.18, { seg: 28 }), { pos: [0, 0.22, 0], color: '#334155' });
      h.add('we', 'Working electrode (glassy carbon)', M.cyl(0.08, 1.5, { seg: 14 }).concat(M.cyl(0.035, 0.02, { seg: 12 }).map(t => t.map(v => [v[0], v[1] - 0.76, v[2]]))), { pos: [0, 0.1, 0], color: '#1f2937', labelAt: [0, -0.55, 0.1] }, '3 mm glassy-carbon (or Pt, Au) disk in an insulating PEEK body. Polish with alumina before each run for reproducible CVs.');
      h.add('re', 'Reference electrode (Ag/AgCl)', M.cyl(0.05, 1.5, { seg: 12 }), { pos: [-0.3, 0.1, 0.18], ...GL, color: '#e0f2fe', alpha: .7, labelAt: [-0.3, 0.4, 0.2] }, 'Provides a stable potential. In organic solvents, add ferrocene at the end and report potentials vs Fc⁺/Fc.');
      h.add('ce', 'Counter electrode (Pt wire)', M.tube(E3.helix(0.06, 0.5, 6), 0.012, 5).map(t => t.map(v => [v[0] + 0.3, v[1] - 0.8, v[2] + 0.15])).concat(M.cyl(0.012, 1.3, { seg: 6 }).map(t => t.map(v => [v[0] + 0.3, v[1] + 0.1, v[2] + 0.15]))), { color: '#e5e7eb', shiny: 1.2, labelAt: [0.3, -0.8, 0.2] }, 'Completes the circuit. Its reaction (often solvent reduction) doesn’t matter for the measurement as long as products don’t reach the working electrode.');
      h.add('purge', 'N₂ purge line', M.cyl(0.02, 1.4, { seg: 6 }), { pos: [0.1, 0.1, -0.35], color: '#94a3b8' }, 'Bubble inert gas for ~5 min to remove O₂ (it is reduced around −1.2 V vs Fc⁺/Fc), then blanket the solution during the scan.');
      h.add('pstat', 'Potentiostat', M.box(1.4, 0.8, 0.9), { pos: [2.2, -0.85, -0.2], color: '#e2e8f0' }, 'Applies the triangular potential waveform and measures µA–nA currents. Controlled by software that plots i vs E live.');
      h.deco(M.box(0.8, 0.45, 0.02), { pos: [2.2, -0.75, 0.26], color: '#0f172a', emissive: .1 });
      const cab = (from, col) => h.deco(M.tube([from, [from[0] + 0.5, from[1] + 0.3, from[2]], [1.6, 0, 0], [1.6, -0.6, -0.2]], 0.025, 5), { color: col });
      cab([0, 0.85, 0], '#16a34a'); cab([-0.3, 0.85, 0.18], '#f8fafc'); cab([0.3, 0.75, 0.15], '#dc2626');
      S.particles = t => { const out = []; for (let i = 0; i < 10; i++) { const u = frac(t * 0.7 + rnd(i)); out.push({ p: [0.1 + (rnd(i) - .5) * 0.06, -1.0 + u * 0.95, -0.35], c: 'rgba(255,255,255,.8)', r: 0.025 }); } return out; };
    }
  });

  SCENES.push({
    id: 'esynth', cat: 'ec', name: 'Electrosynthesis cell', kicker: 'Electrochemistry · preparative electrolysis',
    intro: 'Preparative electrolysis in an undivided cell: two plate electrodes dip into the stirred reaction mixture and a power supply drives a constant current. Oxidation happens at the anode, reduction at the cathode.',
    cam: { yaw: -0.55, pitch: 0.3, dist: 7.5, target: [0.5, 0.1, 0] },
    tour: ['anode', 'cathode', 'vial', 'cap', 'stir', 'psu'],
    build(S, cam) {
      const h = H(S, cam), M = h.M; h.ground(-1.3, 3.2);
      h.add('vial', 'Undivided cell (vial)', M.cyl(0.55, 1.4, { seg: 28, caps: false }), { pos: [0, -0.45, 0], ...GL, color: '#d7ecff' }, 'Substrate, solvent and supporting electrolyte (e.g. LiClO₄, Bu₄NBF₄) in one pot. Simple and scalable; divided cells separate anode and cathode compartments with a membrane or frit.');
      h.deco(M.cyl(0.52, 1.05, { seg: 28 }), { pos: [0, -0.62, 0], color: '#c4b5fd', alpha: .35 });
      h.add('cap', 'Cap with electrode holders', M.cyl(0.6, 0.2, { seg: 28 }), { pos: [0, 0.32, 0], color: '#334155' }, 'Holds the electrodes at a fixed gap (a few mm) — a smaller gap means lower cell voltage.');
      h.add('anode', 'Anode (+, graphite) — oxidation', M.box(0.06, 1.3, 0.4), { pos: [-0.22, -0.3, 0], color: '#374151' }, 'Electrons are removed from the substrate here: e.g. Shono oxidation, Kolbe coupling, TEMPO-mediated alcohol oxidation.');
      h.add('cathode', 'Cathode (−, Pt / Ni / RVC) — reduction', M.box(0.06, 1.3, 0.4), { pos: [0.22, -0.3, 0], color: '#d1d5db', shiny: 1.1 }, 'Electrons are added here. In an oxidative reaction the cathode often just reduces protons to H₂ (the bubbles).');
      h.add('stir', 'Stir bar', M.cyl(0.03, 0.3, { seg: 8 }), { pos: [0, -1.07, 0], rot: [0, 0, PI / 2], color: '#f8fafc', anim: t => ({ rot: [t * 8, 0, 0] }) }, 'Mass transport to the electrodes limits the rate — stir hard.');
      h.add('psu', 'Power supply (galvanostat)', M.box(1.3, 0.75, 0.9), { pos: [2.0, -0.9, -0.1], color: '#e2e8f0' }, 'Constant current (e.g. 10 mA) is simplest; constant potential is more selective. Total charge passed = current × time (F/mol).');
      h.deco(M.tube([[-0.22, 0.45, 0], [-0.2, 1.0, 0], [1.4, 0.8, -0.1], [1.6, -0.5, -0.1]], 0.025, 5), { color: '#dc2626' });
      h.deco(M.tube([[0.22, 0.45, 0], [0.3, 0.9, 0], [1.6, 0.6, -0.1], [1.9, -0.5, -0.1]], 0.025, 5), { color: '#111827' });
      S.particles = t => { const out = [];
        for (let i = 0; i < 16; i++) { const u = frac(t * 0.35 + rnd(i)), y = -1 + rnd(i + 5) * 1.0, z = (rnd(i + 2) - .5) * 0.35; const cat = i % 2; out.push({ p: [cat ? -0.18 + u * 0.36 : 0.18 - u * 0.36, y, z], c: cat ? '#3b82f6' : '#f97316', r: 0.025 }); }
        for (let i = 0; i < 8; i++) { const u = frac(t * 0.6 + rnd(i + 20)); out.push({ p: [0.27, -0.9 + u * 0.8, (rnd(i) - .5) * 0.3], c: 'rgba(255,255,255,.85)', r: 0.022 }); }
        return out; };
    }
  });

  SCENES.forEach(s => { s.cat = s.cat || 'inst'; });
  window.SCENES3D = SCENES;
})();
