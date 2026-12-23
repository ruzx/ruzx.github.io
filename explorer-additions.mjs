// Puts explorer-additions/ on top of explorer/ and makes the first page light. Called by sync-explorer.mjs after every copy;
// by itself:  node explorer-additions.mjs   (safe to run again)
import { cpSync, readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath, pathToFileURL } from "url";
const root = dirname(fileURLToPath(import.meta.url));

export function applyAdditions(out = join(root, "explorer")) {
  cpSync(join(root, "explorer-additions"), out, { recursive: true, filter: (p) => !p.endsWith("README.md") });
  const missed = [];
  const edit = (file, list) => {
    const f = join(out, file); if (!existsSync(f)) return missed.push(file);
    let s = readFileSync(f, "utf8").replace(/\r\n/g, "\n");
    for (const [a, b, mark = b] of list) { if (s.includes(mark)) continue; if (s.includes(a)) s = s.replace(a, () => b); else missed.push(`${file}: ${a.slice(0, 60)}…`); }
    writeFileSync(f, s);
  };
  const card = `<a class="card mod" href="virtual-lab.html"><div class="art"><img src="assets/vlab-preview.webp" alt="" width="520" height="240" loading="lazy"></div><div class="body">
      <span class="cat" style="color:var(--unk)">Virtual lab</span><h3>Use the instruments yourself</h3>
      <p>Walk through a 3D lab and run six instruments step by step, from an electrolysis to an accurate mass. On the screen, with 3D glasses or in a VR headset.</p>
      <span class="go" style="color:var(--unk)">Walk in →</span></div></a>\n    `;
  const simCard = `<a class="card mod" href="simulator.html"><div class="art"><img src="assets/sim-preview.webp" alt="" width="520" height="240" loading="lazy"></div><div class="body">
      <span class="cat" style="color:var(--unk)">Simulator</span><h3>Fly an HPLC and a Q-TOF</h3>
      <p>The bench, the control software and the data analysis, all working. Seven training flights, from a first accurate mass to finding a hidden fault.</p>
      <span class="go" style="color:var(--unk)">Take a seat →</span></div></a>\n    `;
  edit("index.html", [
    // the 3D model on the first page was redrawn 60 times a second, also off screen; now it is a picture and its two scripts are not loaded
    [`<script src="assets/engine3d.js"></script>\n<script src="assets/scenes3d.js"></script>\n`, "", "assets/vlab-preview.webp"],
    [`<canvas data-k="3d"></canvas>`, `<img src="assets/lab-preview.webp" alt="" width="520" height="240" loading="lazy">`],
    [`  .stat{display:flex`, `  .mod .art img{width:100%;height:100%;object-fit:cover;display:block}\n  .stat{display:flex`],
    [`<a class="btn ghost" href="instruments.html">Enter the 3D lab</a>`, `<a class="btn ghost" href="virtual-lab.html">Enter the virtual lab</a>`],
    [`<a class="card mod" href="nmr.html" style="--accent:var(--nmr)">`, simCard + card + `<a class="card mod" href="nmr.html" style="--accent:var(--nmr)">`, `href="simulator.html"><div class="art">`],
    // cards are drawn when they come into view, once per size and theme
    [`function art() {`, `function art(only) {`],
    [`document.querySelectorAll('canvas[data-k]').forEach(cv => {`, `only.forEach(cv => {`],
    [`function all() { art(); hero(); mini3d(); }
window.addEventListener('resize', all); window.addEventListener('oce-redraw', all);
all(); setInterval(() => { hi++; hero(); }, 3200);`, `const cards = [...document.querySelectorAll('canvas[data-k]')], shown = new Set();
const io = new IntersectionObserver(es => { const now = es.filter(e => e.isIntersecting).map(e => e.target).filter(c => !shown.has(c)); now.forEach(c => shown.add(c)); if (now.length) art(now); }, { rootMargin: '200px' });
let heroSeen = true, rt = 0, w0 = innerWidth;
const redraw = () => { hero(); art([...shown]); };
hero(); cards.forEach(c => io.observe(c));
new IntersectionObserver(e => { heroSeen = e[0].isIntersecting; }).observe(document.getElementById('hero'));
window.addEventListener('resize', () => { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(rt); rt = setTimeout(redraw, 150); }); window.addEventListener('oce-redraw', redraw);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => { if (!document.hidden && heroSeen) { hi++; hero(); } }, 4500);`],
  ]);
  edit("instruments.html", [
    // draw only when the model moves or is on screen
    [`function loop(now) {\n  const dt`, `let onScreen = true, still = '', stillN = 0, view = '', cost = 0, drew = 0;\nnew IntersectionObserver(e => { onScreen = e[0].isIntersecting; }).observe(document.querySelector('.stage'));\nfunction loop(now) {\n  if (document.hidden || !onScreen) { last = now; requestAnimationFrame(loop); return; }\n  if (drew) { cost = performance.now() - drew; drew = 0; } const v = scene && [scene.yaw, scene.pitch, scene.dist, scene.hover, scene.selected].join(); if (now - last < (v !== view || scene.auto ? 24 : Math.max(60, 3 * cost))) { requestAnimationFrame(loop); return; } view = v; // smooth while you turn it, calmer for the animation alone, most of all on a slow computer\n  const dt`, `let onScreen = true`],
    [`if (scene.auto) scene.yaw += dt * 0.25; scene.render(); }`, `if (scene.auto) scene.yaw += dt * 0.25;\n    const k = [scene.yaw, scene.pitch, scene.dist, scene.hover, scene.selected, scene.labels, scene.stereo, scene.t, innerWidth, innerHeight, document.body.className, cur.id].join(); if (k !== still) { still = k; stillN = 0; } if (stillN++ < 3) { drew = performance.now(); scene.render(); } }`, `const k = [scene.yaw`],
    [`<p>Instruments, everyday lab equipment and electrochemical cells`, `<p><a href="virtual-lab.html"><b>New: practise in the virtual lab →</b></a> Here you can look inside. Instruments, everyday lab equipment and electrochemical cells`, `New: practise in the virtual lab`],
  ]);
  edit("assets/engine3d.js", [
    [`(window.devicePixelRatio || 1);`, `Math.min(1.5, window.devicePixelRatio || 1);`],
    // faces that point away are skipped before the costly part
    [`const n = V.norm(V.cross(V.sub(tri[1], tri[0]), V.sub(tri[2], tri[0])));`, `const n0 = V.cross(V.sub(tri[1], tri[0]), V.sub(tri[2], tri[0])); if (!p.double && V.dot(n0, V.sub(cam.eye, tri[0])) < 0) return;\n          const n = V.norm(n0);`],
  ]);
  edit("assets/common.js", [[`['instruments.html', '3D lab', '3d'],`, `{ label: '3D lab', items: [['simulator.html', 'Simulator: HPLC and LC/Q-TOF', 'sim'], ['virtual-lab.html', 'Virtual lab: use the instruments', 'vlab'], ['instruments.html', 'Look inside the instruments', '3d']] },`]]);
  // a fixed page background is repainted on every scroll step; a separate fixed layer is not
  edit("assets/style.css", [[`  background-attachment:fixed;\n}`, `}`, `body.hex::before{`],
    [`body.hex h1{`, `body.hex::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:inherit;will-change:transform}\nbody.hex h1{`, `body.hex::before{`],
    // the menu did not fit on a phone and made every page too wide
    [`/* ---------- page heads ---------- */`, `@media (max-width:860px){.topbar{position:static}.topbar .in{flex-wrap:wrap;gap:8px 12px;padding:10px 16px}.topbar .nav{order:9;width:100%;margin:0 -8px;gap:0}.topbar .nav>a,.topbar .nav>.dd>a{padding:0 10px;height:40px}.topbar .themes{margin-left:auto}.topbar .site-home{margin-left:0!important}.wrap{padding:0 16px}}\n/* ---------- page heads ---------- */`, `.topbar .nav{order:9`]]);
  console.log(missed.length ? "Explorer additions: these spots have changed and were left alone:\n  " + missed.join("\n  ") : "Explorer additions: done");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) applyAdditions();
