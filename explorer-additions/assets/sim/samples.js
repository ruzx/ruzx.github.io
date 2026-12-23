// Compounds, samples and methods of the instrument simulator. Values are typical and rounded: good for practice, not for reference.
// lc: [log k in pure water, slope] on C18 · uv: [[max nm, molar absorptivity, width nm]] · esi: ions with share · v50: fragmentor voltage at which half of the ions have fallen apart
export const COMPOUNDS = {
  caffeine: { name: "Caffeine", f: "C8H10N4O2", lc: [1.02, 5.2], uv: [[273, 9700, 13], [206, 22000, 14]], pos: { "[M+H]+": 1, "[M+Na]+": 0.16, "[M+K]+": 0.02 }, resp: 1, v50: 260, frag: [["C6H8N3O", 1]] },
  bnpy: { name: "4-Methoxybenzylpyridinium", f: "C13H14NO", salt: "Cl", sticky: 1, lc: [1.1, 4.5], uv: [[259, 5200, 11], [274, 2400, 10], [228, 11000, 11]], pos: { "M+ (cation)": 1 }, resp: 2.2, v50: 92, w: 11, frag: [["C8H9O", 1]] },
  arbr: { name: "4′-Bromoacetophenone", f: "C8H7BrO", lc: [2.62, 3.5], uv: [[256, 16500, 13], [205, 14000, 12]], pos: { "[M+H]+": 0.6, "[M+Na]+": 0.25 }, resp: 0.12, v50: 210, frag: [["C6H4Br", 1]] },
  acbp: { name: "4-Acetylbiphenyl", f: "C14H12O", lc: [3.55, 4.0], uv: [[282, 22500, 16], [205, 25000, 14]], pos: { "[M+H]+": 1, "[M+Na]+": 0.3 }, resp: 0.55, v50: 220, frag: [["C12H9", 1]] },
  biph: { name: "Biphenyl", f: "C12H10", lc: [4.1, 4.25], uv: [[247, 17000, 14], [202, 42000, 10]], pos: {}, resp: 0 },
  pba: { name: "Phenylboronic acid", f: "C6H7BO2", lc: [1.2, 3.6], uv: [[217, 8300, 9], [268, 520, 9]], pos: {}, resp: 0 },
  para: { name: "Paracetamol", f: "C8H9NO2", lc: [0.72, 5.0], uv: [[244, 13500, 15], [200, 18000, 12]], pos: { "[M+H]+": 1, "[M+Na]+": 0.2 }, resp: 0.7, v50: 170, frag: [["C6H8NO", 1]], neg: { "[M-H]-": 1 }, nresp: 0.4 },
  ibu: { name: "Ibuprofen", f: "C13H18O2", lc: [3.75, 4.3], uv: [[221, 9200, 10], [264, 330, 9]], pos: { "[M+Na]+": 1 }, resp: 0.006, v50: 300, neg: { "[M-H]-": 1 }, nresp: 0.5, nv50: 105, nfrag: [["C12H17", -1]] },
  lido: { name: "Lidocaine", f: "C14H22N2O", lc: [1.45, 4.4], uv: [[263, 480, 8], [203, 21000, 12]], pos: { "[M+H]+": 1, "[M+Na]+": 0.03 }, resp: 1.9, v50: 200, frag: [["C5H12N", 1]] },
  tea: { name: "Triethylamine", f: "C6H15N", sticky: 1, lc: [0.1, 1], uv: [], pos: { "[M+H]+": 1 }, resp: 2.4, v50: 400 },
};
export const SAMPLES = [
  { id: "caf", name: "Caffeine", label: "CAF", note: "White solid, 1.0 mg weighed into 1 mL. A good first sample.", comps: { caffeine: 1 } },
  { id: "salt", name: "Benzylpyridinium salt", label: "SALT", note: "4-Methoxybenzylpyridinium chloride, a salt with a weak C–N bond.", comps: { bnpy: 1 }, salt: 1 },
  { id: "suz", name: "Suzuki reaction, crude", label: "SUZ", note: "4′-Bromoacetophenone + phenylboronic acid, after work-up. A little palladium black is floating around.", comps: { acbp: 0.62, arbr: 0.24, biph: 0.08, pba: 0.06 }, cloudy: 1 },
  { id: "pain", name: "Painkiller tablet extract", label: "PAIN", note: "Paracetamol, caffeine and ibuprofen from one crushed tablet. Cloudy from the tablet filler.", comps: { para: 0.52, caffeine: 0.1, ibu: 0.38 }, cloudy: 1 },
  { id: "ibu", name: "Ibuprofen", label: "IBU", note: "A carboxylic acid, 1.0 mg in 1 mL.", comps: { ibu: 1 } },
  { id: "x7", name: "Unknown X-7", label: "X-7", note: "Found in the fridge. White solid, dissolves in methanol. Contains only C, H, N and O.", comps: { lido: 1 }, unknown: 1 },
  { id: "blank", name: "Pure methanol (wash)", label: "WASH", note: "For blanks and for washing the needle.", comps: {} },
];
export const SOLVENTS = { meoh: { name: "Methanol", s: 0.75 }, start: { name: "Starting mixture (water/acetonitrile)", s: 0.2 }, acn: { name: "Acetonitrile", s: 1 }, dcm: { name: "Dichloromethane", s: 2, bad: "Dichloromethane does not mix with water, and chlorinated solvents are not allowed on this instrument. The droplet stays together, the peak is ruined, and the source forms HCl." } };
export const BOTTLES = { A: { name: "Acetonitrile", k: "acn" }, B: { name: "Methanol", k: "meoh" }, C: { name: "Water + 0.1 % formic acid", k: "water" }, D: { name: "Isopropanol", k: "ipa" } };
export const COLUMNS = { 1: { name: "C18, 150 × 4.6 mm, 5 µm", V0: 1.5, N: 11000, K: 95, short: "C18 150 mm" }, 2: { name: "C18, 50 × 2.1 mm, 2.7 µm", V0: 0.12, N: 9500, K: 390, short: "C18 50 mm" }, 3: { name: "Bypass (no column)", V0: 0, N: 0, K: 0, short: "Bypass" } };
const ms = (o) => ({ pol: "Positive", stream: "MS", gasT: 300, gas: 8, neb: 35, sheathT: 350, sheathF: 11, vcap: 3500, nozzle: 1000, frag: 175, skim: 65, oct: 750, lo: 100, hi: 1700, rate: 1, ref: true, ...o });
const m = (name, info, o) => ({ name, info, inj: 0.2, wash: true, flow: 1, stop: 3, post: 0, max: 400, min: 0, A: 0, B: 90, C: 10, D: 0, grad: [], col: 3, colT: 30, wl: [254, 220], ms: ms(o.ms), ...o, ...(o.ms ? { ms: ms(o.ms) } : {}) });
export const METHODS = [
  m("Direct injection pos.m", "No column. Everything reaches the detector at once, after 0.1 min.", {}),
  m("Direct injection neg.m", "No column, negative ions.", { ms: { pol: "Negative", frag: 120, vcap: 3000 } }),
  m("C18_5-95_ACN_15min.m", "Slow gradient for unknown mixtures, 150 mm column.", { inj: 1, stop: 18, post: 3, A: 5, B: 0, C: 95, grad: [[0, 5, 0, 95, 0], [12, 95, 0, 5, 0], [15, 95, 0, 5, 0], [15.2, 5, 0, 95, 0]], col: 1, colT: 35 }),
  m("C18_20-95_ACN_fast.m", "Fast gradient on the short column.", { inj: 1, stop: 7, post: 1.5, flow: 0.4, A: 20, B: 0, C: 80, grad: [[0, 20, 0, 80, 0], [4, 95, 0, 5, 0], [5.5, 95, 0, 5, 0], [5.6, 20, 0, 80, 0]], col: 2, colT: 40 }),
  m("C18_isocratic_60ACN.m", "Constant 60 % acetonitrile, 150 mm column.", { inj: 1, stop: 12, A: 60, B: 0, C: 40, col: 1, colT: 35 }),
];
