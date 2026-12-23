import { TOPICS, JOURNALS, PREPRINT, FREE, plain, fetchNew, searchAll, fetchAbstract, merge, pictureOf, isFigure1, fetchPictures } from "./core.js";

const $ = (id) => document.getElementById(id);
const DAY = 864e5, KEEP = 21 * DAY, FIRST = 14 * DAY, PAGE = 40;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const store = { // browser storage can be blocked or full; the page then still works for this visit
  get(k, d) { try { return JSON.parse(localStorage.getItem("paperflask-" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("paperflask-" + k, JSON.stringify(v)); return true; } catch { return false; } },
};

const S = {
  papers: [], topics: new Set(store.get("topics", [])), words: store.get("words", []), saved: store.get("saved", []),
  view: "new", q: "", journal: "", shown: PAGE, loading: true, error: false, all: null, open: new Map(), pics: store.get("pics", {}), onlyPics: store.get("onlyPics", false), broken: new Set(),
  lastVisit: store.get("newest", 0), // newest paper on the previous visit → the "new since" line
};
const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[‐‑–−─]/g, "-");
const textOf = (p) => p._s ??= norm(plain(p.t) + " " + p.a.join(" ") + " " + p.j);
const matchWords = (p, q) => norm(q).split(/\s+/).filter(Boolean).every((w) => textOf(p).includes(w));
const inPick = (p) => !S.topics.size && !S.words.some((w) => w.on) || p.k.some((k) => S.topics.has(k)) || S.words.some((w) => w.on && matchWords(p, w.w));
const pic = (p) => { const u = pictureOf(p, S.pics); return S.broken.has(u) ? "" : u; };
const isSaved = (p) => S.saved.some((x) => x.d === p.d);

function current() {
  let l = S.view === "saved" ? S.saved : S.papers;
  if (S.view === "new" && !S.q) l = l.filter(inPick);
  if (S.onlyPics && S.view === "new" && !S.q) l = l.filter(pic);
  if (S.journal) l = l.filter((p) => p.j === S.journal);
  if (S.q) l = l.filter((p) => matchWords(p, S.q));
  return l;
}

// ---------------------------------------------------------------- drawing
const fmt = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });
const fmtY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dayKey = (ms) => new Date(ms).toDateString();
function dayName(ms) {
  const k = dayKey(ms);
  return k === dayKey(Date.now()) ? "Today" : k === dayKey(Date.now() - DAY) ? "Yesterday" : fmt.format(ms);
}
const names = (a) => a.length > 6 ? a.slice(0, 4).join(", ") + " … " + a.at(-1) : a.join(", ");
function row(p, dated) {
  const sv = isSaved(p), ab = S.open.get(p.d), u = pic(p);
  return `<article class="p${u ? " has" : ""}" data-d="${esc(p.d)}">
${u ? `<button class="ga" data-a="pic" aria-label="Enlarge the picture"><img src="${esc(u)}" alt="${isFigure1(u) ? "Figure 1 of the paper" : "Graphical abstract"}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></button>` : ""}<div class="tx"><h2><a href="https://doi.org/${esc(encodeURI(p.d).replace(/#/g, "%23"))}" target="_blank" rel="noopener">${p.t}</a></h2>
<p class="meta"><b>${esc(p.j)}</b>${p.j === PREPRINT ? " · preprint" : ""}${dated ? " · " + fmtY.format(p.c) : ""}${FREE.has(p.j) ? ' · <span class="free">free to read</span>' : ""}</p>
<p class="meta">${esc(names(p.a))}</p>
${ab === undefined && !u && p.x ? `<p class="pre">${esc(p.x)}</p>` : ""}<div class="act"><button data-a="save" aria-pressed="${sv}">${sv ? "✓ Saved" : "Save"}</button><button data-a="abs" aria-expanded="${ab !== undefined}">${ab !== undefined ? "Hide abstract" : "Abstract"}</button><button data-a="cite">Copy citation</button></div>
${ab !== undefined ? `<p class="abs">${ab}</p>` : ""}</div></article>`;
}
function drawChips() {
  const count = {};
  for (const p of S.papers) for (const k of p.k) count[k] = (count[k] || 0) + 1;
  const none = !S.topics.size && !S.words.some((w) => w.on);
  $("ask").hidden = !none || S.view === "saved" || !!store.get("chose", false);
  $("topics").hidden = S.view === "saved" || !!S.q;
  const keep = $("chips").scrollLeft;
  $("chips").innerHTML = `<button class="chip" data-t="" aria-pressed="${none}">Everything <small>${S.papers.length || ""}</small></button>` +
    TOPICS.map((t) => `<button class="chip" data-t="${t.id}" aria-pressed="${S.topics.has(t.id)}">${esc(t.name)} <small>${count[t.id] || 0}</small></button>`).join("") +
    S.words.map((w, i) => `<button class="chip" data-w="${i}" aria-pressed="${w.on}" title="Your own word. Switch it off and press Delete to remove it.">“${esc(w.w)}” <small>${S.papers.filter((p) => matchWords(p, w.w)).length}</small></button>`).join("") +
    `<button class="chip add" data-add>+ Your own word</button>`;
  $("chips").scrollLeft = keep;
}
function draw() {
  $("v-new").setAttribute("aria-pressed", S.view === "new");
  $("v-saved").setAttribute("aria-pressed", S.view === "saved");
  $("n-saved").textContent = S.saved.length || "";
  $("savedbar").hidden = S.view !== "saved" || !S.saved.length;
  const l = current(), part = l.slice(0, S.shown), byDay = S.view === "new" && !S.q;
  let h = "", d = "", line = false;
  for (const [i, p] of part.entries()) {
    if (byDay) {
      if (S.lastVisit && !line && i > 0 && p.c <= S.lastVisit) { h += `<p class="seen">You have seen the papers below this line before.</p>`; line = true; d = ""; }
      else if (S.lastVisit && i === 0 && p.c <= S.lastVisit) line = true;
      const k = dayKey(p.c);
      if (k !== d) { h += `<h2 class="day">${dayName(p.c)}</h2>`; d = k; }
    }
    h += row(p, !byDay);
  }
  if (!l.length && !(S.loading && !S.papers.length)) h = empty();
  else if (byDay && l.length <= S.shown && !S.loading) h += `<p class="empty">That is everything from the last ${Math.max(1, Math.round((Date.now() - l.at(-1).c) / DAY))} days.</p>`;
  if (S.q && S.view === "new") h += searchBlock();
  $("list").innerHTML = h;
  status(l.length);
}
function empty() {
  if (S.view === "saved") return `<div class="empty"><p>${S.q || S.journal ? "No saved paper matches." : "Nothing saved yet. Press Save under a paper and it will wait for you here, also offline."}</p></div>`;
  if (S.q) return `<div class="empty"><p>No recent paper matches “${esc(S.q)}”.</p></div>`;
  if (S.error && !S.papers.length) return `<div class="empty"><p>The papers could not be loaded. Check your connection, then try again.</p><button class="big" data-retry>Try again</button></div>`;
  return `<div class="empty"><p>No papers here in the last two weeks. Add another topic${S.onlyPics ? ", switch off “Only with picture”" : ""}${S.journal ? " or choose “All journals”" : ""}.</p></div>`;
}
function searchBlock() {
  const a = S.all;
  if (!a || a.q !== S.q) return `<div class="all"><button class="big" data-all>Search all years for “${esc(S.q)}”</button></div>`;
  if (a.state === "wait") return `<div class="all" role="status">Searching all years…</div>`;
  if (a.state === "fail") return `<div class="all"><p>The search did not answer.</p><button class="big" data-all>Try again</button></div>`;
  return `<h2 class="day">All journals, all years: best matches</h2>` + (a.list.map((p) => row(p, true)).join("") || `<p class="empty">Nothing found.</p>`);
}
function status(n) {
  const s = S.view === "saved" ? `${n} saved ${n === 1 ? "paper" : "papers"}` : `${n} ${n === 1 ? "paper" : "papers"}`;
  $("status").textContent = S.loading ? (S.papers.length ? `${s} · updating…` : "Loading papers…") : S.error && S.view === "new" ? `${s} · ${navigator.onLine ? "Crossref is not answering, showing the last copy" : "offline, showing the last copy"}` : s;
}
function drawJournals() {
  const have = new Set([...S.papers, ...S.saved].map((p) => p.j));
  $("journal").innerHTML = `<option value="">All journals</option>` + [PREPRINT, ...JOURNALS.map((j) => j[1])].filter((j) => have.has(j)).map((j) => `<option${j === S.journal ? " selected" : ""}>${esc(j)}</option>`).join("");
}
let toastT;
function toast(t) { $("toast").textContent = t; $("toast").classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.remove("on"), 2600); }

// ---------------------------------------------------------------- actions
const find = (d) => S.papers.find((p) => p.d === d) || S.saved.find((p) => p.d === d) || S.all?.list?.find((p) => p.d === d);
const bare = ({ d, t, a, j, c, k, i, x }) => ({ d, t, a, j, c, k, i, x });
function redraw(d) { // one paper only, so the page does not jump
  document.querySelectorAll(`.p[data-d="${CSS.escape(d)}"]`).forEach((el) => {
    const act = el.contains(document.activeElement) && document.activeElement.dataset.a;
    const t = document.createElement("template"); t.innerHTML = row(find(d), S.view === "saved" || !!S.q); const n = t.content.firstElementChild;
    el.replaceWith(n); if (act) n.querySelector(`[data-a=${act}]`)?.focus({ preventScroll: true });
  });
}
function save(p) {
  const had = isSaved(p);
  S.saved = had ? S.saved.filter((x) => x.d !== p.d) : [{ ...bare(p), i: pic(p) || undefined }, ...S.saved];
  const ok = store.set("saved", S.saved);
  $("n-saved").textContent = S.saved.length || "";
  if (S.view === "saved" && had) { S.papers.some((x) => x.d === p.d) || S.papers.push(p); draw(); toast("Removed from Saved"); } else redraw(p.d);
  if (!ok) toast("This browser blocks storage, so the paper is saved only until you close the page");
}
async function abstract(p) {
  if (S.open.has(p.d)) { S.open.delete(p.d); return redraw(p.d); }
  S.open.set(p.d, "Loading…"); redraw(p.d);
  let t;
  try { t = await fetchAbstract(p.d) || "The publisher does not share this abstract. Open the title to read it on the journal page."; } catch { t = "The abstract could not be loaded. You may be offline."; }
  if (S.open.has(p.d)) { S.open.set(p.d, t); redraw(p.d); }
}
function enlarge(p) {
  const u = pic(p), d = $("big");
  d.innerHTML = `<img src="${esc(u)}" alt="" referrerpolicy="no-referrer"><p>${p.t}</p><p class="meta">${isFigure1(u) ? "Figure 1" : "Graphical abstract"}, ${esc(p.j)}</p><form method="dialog"><a href="https://doi.org/${esc(encodeURI(p.d).replace(/#/g, "%23"))}" target="_blank" rel="noopener">Open the paper</a><button>Close</button></form>`;
  d.showModal();
}
const cite = (p) => `${p.a.join(", ")}. ${plain(p.t)}. ${p.j} ${new Date(p.c).getUTCFullYear()}. https://doi.org/${p.d}`;
async function copy(t) { try { await navigator.clipboard.writeText(t); toast("Citation copied"); } catch { toast("Copying is blocked in this browser"); } }
function file(name, type, text) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
const fam = (n) => { const w = n.split(" "); return w.length > 1 ? `${w.at(-1)}, ${w.slice(0, -1).join(" ")}` : n; };
const tex = (s) => s.replace(/[&%$#_{}]/g, "\\$&");
const bib = (l) => l.map((p, i) => `@${p.j === PREPRINT ? "misc" : "article"}{${norm(fam(p.a[0] || "paper").split(",")[0]).replace(/[^a-z]/g, "")}${new Date(p.c).getUTCFullYear()}_${i + 1},\n  author = {${tex(p.a.map(fam).join(" and "))}},\n  title = {{${tex(plain(p.t))}}},\n  ${p.j === PREPRINT ? "howpublished" : "journal"} = {${tex(p.j)}},\n  year = {${new Date(p.c).getUTCFullYear()}},\n  doi = {${p.d}}\n}`).join("\n\n");
const ris = (l) => l.map((p) => [`TY  - ${p.j === PREPRINT ? "UNPB" : "JOUR"}`, ...p.a.map((a) => "AU  - " + fam(a)), "TI  - " + plain(p.t), "JO  - " + p.j, "PY  - " + new Date(p.c).getUTCFullYear(), "DO  - " + p.d, "UR  - https://doi.org/" + p.d, "ER  - "].join("\r\n")).join("\r\n\r\n");
async function everywhere() {
  const q = S.q; S.all = { q, state: "wait" }; draw();
  try { const list = await searchAll(q); S.all = S.all.q === q ? { q, state: "ok", list } : S.all; } catch { if (S.all.q === q) S.all = { q, state: "fail" }; }
  if (S.q === q) draw();
}
function go(view) { S.view = view; S.shown = PAGE; drawChips(); draw(); scrollTo(0, 0); }

$("chips").addEventListener("click", (e) => {
  if (e.target.closest("form")) return; // the "your own word" box handles itself
  const b = e.target.closest("button"); if (!b) return;
  if ("add" in b.dataset) return addWord(b);
  if (b.dataset.w) { const w = S.words[b.dataset.w]; w.on = !w.on; store.set("words", S.words); }
  else if (!b.dataset.t) { S.topics.clear(); S.words.forEach((w) => w.on = false); store.set("words", S.words); }
  else S.topics.has(b.dataset.t) ? S.topics.delete(b.dataset.t) : S.topics.add(b.dataset.t);
  store.set("topics", [...S.topics]); store.set("chose", true);
  const sel = b.dataset.w ? `[data-w="${b.dataset.w}"]` : `[data-t="${b.dataset.t}"]`;
  S.shown = PAGE; drawChips(); draw(); $("chips").querySelector(sel)?.focus({ preventScroll: true });
});
$("chips").addEventListener("keydown", (e) => {
  const w = e.target.dataset?.w;
  if (w !== undefined && (e.key === "Delete" || e.key === "Backspace")) removeWord(+w);
});
function removeWord(i) { S.words.splice(i, 1); store.set("words", S.words); drawChips(); draw(); $("chips").querySelector("[data-add]").focus(); }
function addWord(b) {
  const f = document.createElement("form"); f.className = "wordbox";
  f.innerHTML = `<input aria-label="Your own word" placeholder="e.g. thianthrenium" maxlength="60"><button class="chip">Add</button>`;
  b.replaceWith(f); const inp = f.firstElementChild; inp.focus();
  if (S.words.length) { const c = document.createElement("button"); c.type = "button"; c.className = "chip"; c.textContent = `Remove “${S.words.at(-1).w}”`; c.onclick = () => removeWord(S.words.length - 1); f.append(c); }
  f.onsubmit = (e) => { e.preventDefault(); const w = inp.value.trim(); if (w && !S.words.some((x) => norm(x.w) === norm(w))) { S.words.push({ w, on: true }); store.set("words", S.words); store.set("chose", true); } S.shown = PAGE; drawChips(); draw(); };
  f.onkeydown = (e) => { if (e.key === "Escape") { drawChips(); $("chips").querySelector("[data-add]").focus(); } };
}
$("list").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if ("all" in b.dataset) return everywhere();
  if ("retry" in b.dataset) return refresh();
  const p = find(b.closest(".p")?.dataset.d); if (!p) return;
  ({ save, abs: abstract, pic: enlarge, cite: (x) => copy(cite(x)) })[b.dataset.a]?.(p);
});
let qT;
$("q").addEventListener("input", (e) => { clearTimeout(qT); qT = setTimeout(() => { S.q = e.target.value.trim(); S.shown = PAGE; drawChips(); draw(); }, 90); });
$("q").addEventListener("keydown", (e) => { if (e.key === "Enter") { clearTimeout(qT); S.q = e.target.value.trim(); drawChips(); if (S.q && S.view === "new") everywhere(); else draw(); } if (e.key === "Escape") { e.target.value = ""; S.q = ""; drawChips(); draw(); } });
$("list").addEventListener("error", (e) => { // a picture that does not load makes room for the text
  if (e.target.tagName !== "IMG") return;
  const d = e.target.closest(".p").dataset.d, p = find(d); if (!p) return;
  S.broken.add(e.target.getAttribute("src")); redraw(d);
}, true);
$("big").addEventListener("click", (e) => { if (e.target === $("big")) $("big").close(); });
$("pics").checked = S.onlyPics;
$("pics").addEventListener("change", (e) => { S.onlyPics = e.target.checked; store.set("onlyPics", S.onlyPics); S.shown = PAGE; draw(); });
$("journal").addEventListener("change", (e) => { S.journal = e.target.value; S.shown = PAGE; draw(); });
$("v-new").onclick = () => go("new");
$("v-saved").onclick = () => go("saved");
$("bib").onclick = () => file("paperflask.bib", "text/plain", bib(S.saved));
$("ris").onclick = () => file("paperflask.ris", "application/x-research-info-systems", ris(S.saved));
new IntersectionObserver((en) => { if (en[0].isIntersecting && current().length > S.shown) { S.shown += PAGE; draw(); } }, { rootMargin: "1200px" }).observe($("more"));

let at = null;
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || document.querySelector("dialog[open]")) return;
  if (e.key === "/") { e.preventDefault(); return $("q").focus(); }
  const rows = [...document.querySelectorAll(".p")]; if (!rows.length) return;
  let i = rows.findIndex((r) => r.contains(document.activeElement)); if (i < 0 && at) i = rows.findIndex((r) => r.dataset.d === at);
  if (e.key === "j" || e.key === "k") { i = Math.max(0, Math.min(rows.length - 1, i + (e.key === "j" ? 1 : -1))); at = rows[i].dataset.d; rows[i].querySelector("h2 a").focus(); rows[i].scrollIntoView({ block: "nearest" }); }
  else if (i >= 0 && (e.key === "s" || e.key === "a")) rows[i].querySelector(`[data-a=${e.key === "s" ? "save" : "abs"}]`).click();
});

// ---------------------------------------------------------------- loading: own copy → collected file → Crossref
// The collected file is made every few hours by .github/workflows/papers.yml; data/latest.json is the copy that came with the page.
const COLLECTED = "https://raw.githubusercontent.com/ruzx/ruzx.github.io/papers-data/latest.json";
const trim = (l) => { const min = Date.now() - KEEP; return l.filter((p) => p.c > min); };
function take(l) { const old = new Map(S.papers.map((p) => [p.d, p])); for (const p of l) { p.i ||= old.get(p.d)?.i; } S.papers = trim(merge(l, S.papers)); }
function addPics(m) { Object.assign(S.pics, m); }
function show(force) { drawChips(); if (force || scrollY < 400) draw(); else status(current().length); }
async function collected() {
  for (const u of S.papers.length ? [COLLECTED] : [COLLECTED, "data/latest.json"]) {
    try { const r = await fetch(u); if (!r.ok) continue; const j = await r.json(); take(j.papers); addPics(j.pictures || {}); return j.made; } catch { /* next one */ }
  }
  return 0;
}
let busy = false;
async function refresh() {
  if (busy) return; busy = true;
  S.loading = true; S.error = false; draw();
  const made = await collected();
  drawJournals(); show(!S.papers.length || !store.get("checked", 0));
  // "checked" moves on only after a complete run, so an interrupted one leaves no gap
  const start = Date.now(), since = Math.max(start - FIRST, Math.max(store.get("checked", 0), made) - DAY);
  if (start - made > DAY) fetchPictures().then((m) => { addPics(m); show(); });
  try {
    await fetchNew(since, (batch) => { take(batch); show(); });
    store.set("checked", start);
  } catch { S.error = true; }
  S.loading = false; busy = false;
  const have = new Set(S.papers.map((p) => p.d.toLowerCase()));
  S.pics = Object.fromEntries(Object.entries(S.pics).filter(([d]) => have.has(d)));
  store.set("papers", S.papers.map(bare)); store.set("pics", S.pics);
  if (S.papers[0]) store.set("newest", S.papers[0].c);
  drawJournals(); show();
}
S.papers = trim(store.get("papers", []));
if (S.papers.length) { drawJournals(); drawChips(); draw(); } else store.set("checked", 0);
refresh();
document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - store.get("checked", 0) > 36e5) refresh(); });

// ---------------------------------------------------------------- app
let ask;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e; $("install").hidden = false; });
addEventListener("appinstalled", () => { $("install").hidden = true; });
$("install").onclick = async () => { await ask?.prompt(); $("install").hidden = true; };
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
window.reportContext = () => `Paperflask: ${S.view}, topics ${[...S.topics].join(", ") || "all"}${S.q ? `, search "${S.q}"` : ""}`;
