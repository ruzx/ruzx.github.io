// Career "reaction scheme" in the style of a chemical-drawing program, rendered from profile.json → "scheme".
// Each step is a compound (small skeletal drawing + bold number), each arrow carries reagents (above) and
// conditions (below). Pure SVG/HTML, no dependencies; prints in black and white.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const f = (n) => +n.toFixed(1);

// ---- tiny drawing kit (bond length ≈ 15 px, ChemDraw-ish proportions)
const ring = (cx, cy, r, n = 6, rot = -90, sy = 1) =>
  Array.from({ length: n }, (_, k) => { const a = ((rot + (360 / n) * k) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a) * sy]; });
const poly = (pts) => `<polygon points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}"/>`;
const line = (a, b, cls = "") => `<line${cls ? ` class="${cls}"` : ""} x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/>`;
function benzene(cx, cy, r = 15) {
  const p = ring(cx, cy, r), q = ring(cx, cy, r * 0.72);
  const inner = [0, 2, 4].map((k) => { const a = q[k], b = q[(k + 1) % 6]; const t = 0.14; return line([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t]); });
  return { svg: poly(p) + inner.join(""), v: p };
}
const lab = (x, y, t, cls = "") => `<text class="${cls}" x="${f(x)}" y="${f(y)}">${t}</text>`;
const knock = (x, y, w = 9) => `<rect class="ko" x="${f(x - w / 2)}" y="${f(y - 7)}" width="${w}" height="13"/>`; // white box under an atom label

const STRUCTS = {
  // thiacalix[4]arene-like macrocycle: four arenes bridged by S
  macrocycle() {
    const c = [[34, 26], [86, 26], [86, 66], [34, 66]].map(([x, y]) => benzene(x, y, 11));
    let s = c.map((b) => b.svg).join("");
    const S = [[60, 22], [90, 46], [60, 70], [30, 46]];
    s += line(c[0].v[1], [55, 22]) + line([65, 22], c[1].v[5]) + line(c[1].v[3], [90, 41]) + line([90, 51], c[2].v[0]);
    s += line(c[2].v[5], [65, 70]) + line([55, 70], c[3].v[1]) + line(c[3].v[0], [30, 51]) + line([30, 41], c[0].v[3]);
    return s + S.map(([x, y]) => lab(x, y + 4, "S", "at")).join("");
  },
  // pyranose sugar
  sugar() {
    const p = ring(58, 46, 17, 6, -30);
    let s = poly(p) + knock(p[0][0], p[0][1]) + lab(p[0][0], p[0][1] + 4, "O", "at");
    const sub = [[1, [16, 6], "OH"], [2, [0, 15], "OH"], [3, [-16, 6], "HO"], [4, [-12, -12], ""], [5, [0, -14], ""]];
    for (const [k, [dx, dy], t] of sub) {
      const a = p[k], b = [a[0] + dx, a[1] + dy];
      s += line(a, t ? [a[0] + dx * 0.6, a[1] + dy * 0.6] : b);
      if (t) s += lab(b[0], b[1] + 4, t, "at");
    }
    s += lab(p[4][0] - 18, p[4][1] - 12, "HO", "at");
    return s;
  },
  // arene bearing an isotope-labelled methyl
  labelled() {
    const b = benzene(46, 48, 16);
    return b.svg + line(b.v[1], [80, 40]) + lab(96, 44, "¹³CD₃", "at hi") + line(b.v[4], [16, 40]) + lab(10, 38, "R", "at");
  },
  // ferrocene (redox mediator)
  ferrocene() {
    const top = ring(60, 24, 20, 5, -90, 0.38), bot = ring(60, 70, 20, 5, -90, 0.38);
    return poly(top) + poly(bot) + line([60, 31], [60, 39]) + line([60, 55], [60, 63]) + lab(60, 51, "Fe", "at hi");
  },
  // amide-directed C–H functionalisation: ortho C–H highlighted
  ch() {
    const b = benzene(42, 52, 16);
    const c = [b.v[1][0] + 14, b.v[1][1] - 8];
    return b.svg + line(b.v[1], c) + line(c, [c[0], c[1] - 14]) + line([c[0] + 3, c[1]], [c[0] + 3, c[1] - 14]) + lab(c[0] + 1, c[1] - 18, "O", "at")
      + line(c, [c[0] + 12, c[1] + 7]) + lab(c[0] + 26, c[1] + 12, "NHQ", "at")
      + line(b.v[2], [b.v[2][0] + 13, b.v[2][1] + 8], "hi") + lab(b.v[2][0] + 19, b.v[2][1] + 13, "H", "at hi");
  },
  // catalyst + electrodes
  electro() {
    const b = benzene(60, 52, 15);
    return `<rect class="el" x="10" y="18" width="7" height="58"/><rect class="el" x="103" y="18" width="7" height="58"/>`
      + lab(13.5, 13, "+", "at") + lab(106.5, 13, "−", "at") + b.svg + lab(60, 26, "R₂S", "at hi")
      + `<path class="hi" d="M24 50 q6 -8 12 0" fill="none"/>` + lab(30, 66, "e⁻", "at");
  },
  // the open position: a dashed, unfinished ring
  target() {
    const p = ring(60, 46, 22);
    return `<polygon class="dash" points="${p.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}"/>` + lab(60, 52, "?", "q");
  },
};

const ARROW_H = `<svg class="rx-h" viewBox="0 0 120 12" aria-hidden="true"><line x1="2" y1="6" x2="108" y2="6"/><path d="M118 6 L104 1.5 L107 6 L104 10.5 Z"/></svg>`;
const ARROW_V = `<svg class="rx-v" viewBox="0 0 12 60" aria-hidden="true"><line x1="6" y1="2" x2="6" y2="48"/><path d="M6 58 L1.5 44 L6 47 L10.5 44 Z"/></svg>`;
const TOOLS = ["M4 4h8v8H4z", "M3 13 13 3", "M8 2l5.2 3v6L8 14l-5.2-3V5z", "M4 4h8M8 4v9", "M2 8h10m-3-3 3 3-3 3", "M3 11l5-8 5 8z"];

export function renderScheme(P) {
  const S = P.scheme;
  if (!S?.steps?.length) return "";
  const countries = new Set(P.experience.map((e) => e.place.split(",").pop().trim())).size;
  const letters = "abcdefghijklmnop";
  let body = "";
  S.steps.forEach((st, i) => {
    const num = st.target ? `${i + 1}` : `${i + 1}`;
    const draw = (STRUCTS[st.struct] || STRUCTS.target)();
    const inner = `<svg class="mol" viewBox="0 0 120 92" role="img" aria-label="${esc(st.name)}">${draw}</svg>
      <span class="cpd-n">${num}</span><span class="cpd-name">${esc(st.name)}</span>${st.sub ? `<span class="cpd-sub">${esc(st.sub)}</span>` : ""}`;
    body += st.link ? `<a class="cpd${st.target ? " tgt" : ""}" href="${esc(st.link)}">${inner}</a>` : `<div class="cpd${st.target ? " tgt" : ""}">${inner}</div>`;
    const a = S.arrows?.[i];
    if (a && i < S.steps.length - 1) body += `<div class="rx${S.steps[i + 1].target ? " rx-open" : ""}"><span class="rx-above">${esc(a.above)}</span>${ARROW_H}${ARROW_V}<span class="rx-below">(${letters[i]}) ${esc(a.below)}</span></div>`;
  });
  const alt = "Career scheme: " + S.steps.map((st, i) => `${i + 1} ${st.name}${st.sub ? " (" + st.sub + ")" : ""}`).join(" → ");
  const drawn = S.image
    ? `<a class="cd-img" href="${esc(S.image)}" title="Open full size"><img src="${esc(S.image)}" alt="${esc(alt)}" width="2000" loading="lazy"></a>`
    : null;
  const cond = S.arrows.slice(0, S.steps.length - 1).map((a, i) => `(${letters[i]}) ${esc(a.above)}; ${esc(a.below)}`).join(". ");
  return `<section class="cdwin" aria-label="Career at a glance">
  <div class="cd-title"><i></i><i></i><i></i><span>${esc(S.file || "career.cdxml")}</span></div>
  <div class="cd-menu">${["File", "Edit", "View", "Object", "Structure", "Text", "Window", "Help"].map((m) => `<span>${m}</span>`).join("")}</div>
  <div class="cd-body">
    <div class="cd-tools" aria-hidden="true">${TOOLS.map((d) => `<svg viewBox="0 0 16 16"><path d="${d}"/></svg>`).join("")}</div>
    <div class="cd-page">
      ${drawn || `<div class="scheme">${body}</div>
      <p class="cd-cap"><b>${esc(S.title || "Scheme 1.")}</b> ${esc(S.caption || "")} Conditions: ${cond}${/[.?!]$/.test(cond) ? "" : "."}</p>`}
    </div>
  </div>
  <div class="cd-status"><span>${P.experience.length} positions</span><span>${countries} countries</span><span>${P.publications.length} publications</span><span>${P.awards.length} awards &amp; fellowships</span><span class="cd-hint">${S.image ? "Click the scheme to open it full size" : "Tip: click a compound for the research behind it"}</span></div>
</section>`;
}
