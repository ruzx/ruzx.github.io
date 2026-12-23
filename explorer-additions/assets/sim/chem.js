// Formulas, exact masses, isotope patterns and ions. No page code in here, so it can be tested with node.
export const ME = 0.000548579909;
const ISO = { H: [[1.00782503207, 0.999885], [2.0141017778, 0.000115]], C: [[12, 0.9893], [13.0033548378, 0.0107]], N: [[14.0030740048, 0.99636], [15.0001088982, 0.00364]], O: [[15.99491461956, 0.99757], [16.9991317, 0.00038], [17.999161, 0.00205]], F: [[18.99840322, 1]], Na: [[22.9897692809, 1]], P: [[30.97376163, 1]], S: [[31.972071, 0.9499], [32.97145876, 0.0075], [33.9678669, 0.0425]], Cl: [[34.96885268, 0.7576], [36.96590259, 0.2424]], K: [[38.96370668, 0.932581], [40.96182576, 0.067302]], Br: [[78.9183371, 0.5069], [80.9162906, 0.4931]], B: [[11.0093054, 0.801], [10.012937, 0.199]], I: [[126.904473, 1]], Si: [[27.9769265, 0.92223], [28.9764947, 0.04685], [29.9737702, 0.03092]] };
export function parse(s) {
  const t = String(s).replace(/[\s·.+-]/g, ""); if (!t) return null; let i = 0;
  const num = () => { let n = ""; while (/\d/.test(t[i] || "")) n += t[i++]; return n ? +n : 1; };
  const grp = (depth) => { const o = {}; while (i < t.length) {
    if (t[i] === "(") { i++; const g = grp(depth + 1); if (!g || t[i - 1] !== ")") return null; const n = num(); for (const e in g) o[e] = (o[e] || 0) + g[e] * n; }
    else if (t[i] === ")") { if (!depth) return null; i++; return o; }
    else { const m = /^[A-Z][a-z]?/.exec(t.slice(i)); if (!m) return null; let e = m[0]; if (!ISO[e]) e = e[0]; if (!ISO[e]) return null; i += e.length; const n = num(); o[e] = (o[e] || 0) + n; } }
    return depth ? null : o; };
  return grp(0);
}
export const add = (a, b, k = 1) => { const o = { ...a }; for (const e in b) o[e] = (o[e] || 0) + k * b[e]; for (const e in o) { if (o[e] < 0) return null; if (!o[e]) delete o[e]; } return o; };
export const text = (f) => ["C", "H", ...Object.keys(f).filter((e) => e !== "C" && e !== "H").sort()].filter((e) => f[e]).map((e) => e + (f[e] > 1 ? f[e] : "")).join("");
export const mono = (f) => Object.entries(f).reduce((s, [e, n]) => s + n * ISO[e][0][0], 0);
export const avg = (f) => Object.entries(f).reduce((s, [e, n]) => s + n * ISO[e].reduce((a, [m, p]) => a + m * p, 0), 0);
const merge = (l) => { l.sort((a, b) => a[0] - b[0]); const o = []; for (const [m, p] of l) { const q = o[o.length - 1]; if (q && m - q[0] < 0.004) { q[0] = (q[0] * q[1] + m * p) / (q[1] + p); q[1] += p; } else o.push([m, p]); } return o.filter((x) => x[1] > 2e-5); };
const conv = (a, b) => merge(a.flatMap(([m, p]) => b.map(([n, q]) => [m + n, p * q])));
/** isotope pattern of an ion: [[m/z, share relative to the first (monoisotopic) peak]] */
export function pattern(f, z = 1) {
  let d = [[0, 1]];
  for (const e in f) { let n = f[e], base = ISO[e].map((x) => [...x]); while (n) { if (n & 1) d = conv(d, base); n >>= 1; if (n) base = conv(base, base); } }
  const m0 = mono(f), first = d.reduce((a, b) => (Math.abs(b[0] - m0) < Math.abs(a[0] - m0) ? b : a));
  return d.map(([m, p]) => [(m - z * ME) / Math.abs(z), p / first[1]]).filter((x) => x[1] > 0.002);
}
export const ADDUCTS = {
  "[M+H]+": { f: { H: 1 }, z: 1 }, "[M+Na]+": { f: { Na: 1 }, z: 1 }, "[M+K]+": { f: { K: 1 }, z: 1 }, "[M+NH4]+": { f: { N: 1, H: 4 }, z: 1 }, "M+ (cation)": { f: {}, z: 1 },
  "[M-H]-": { f: { H: -1 }, z: -1 }, "[M+HCOO]-": { f: { C: 1, H: 1, O: 2 }, z: -1 }, "M- (anion)": { f: {}, z: -1 },
};
export const ion = (f, a) => { const A = ADDUCTS[a]; const g = add(f, A.f); return g && { f: g, z: A.z, mz: mono(g) - A.z * ME, iso: pattern(g, A.z) }; };
/** formulas that fit a neutral mass within ppm; C H N O S and halogens, with simple valence rules */
export function candidates(M, ppm, max = { N: 5, O: 10, S: 1, Cl: 1, Br: 1 }, cation = false) {
  const tol = M * ppm * 1e-6, out = [], m = (e) => ISO[e][0][0];
  for (let br = 0; br <= max.Br; br++) for (let cl = 0; cl <= max.Cl; cl++) for (let s = 0; s <= max.S; s++) for (let o = 0; o <= max.O; o++) for (let n = 0; n <= max.N; n++) {
    const r = M - br * m("Br") - cl * m("Cl") - s * m("S") - o * m("O") - n * m("N"); if (r < 12) continue;
    for (let c = Math.max(1, Math.floor(r / 14.4) - 2); c <= r / 12; c++) {
      const h = Math.round((r - 12 * c) / m("H")); if (h < 0) break; const d = r - 12 * c - h * m("H"); if (Math.abs(d) > tol) continue;
      const dbe = c - (h + cl + br) / 2 + n / 2 + 1; if (dbe < 0 || (dbe + (cation ? 0.5 : 0)) % 1 || h < c * 0.3 || o > c || n > c) continue;
      out.push({ f: text({ C: c, H: h, N: n, O: o, S: s, Cl: cl, Br: br }), ppm: (d / M) * 1e6, dbe });
    }
  }
  return out.sort((a, b) => Math.abs(a.ppm) - Math.abs(b.ppm));
}
