// Static site generator for ruzx.github.io — no dependencies.
//   node build.mjs   writes the pages (index.html, cv/, blog/, feed.xml …) straight into this folder,
//                    so GitHub Pages "Deploy from a branch" serves them as they are. Commit the result.
//   node serve.mjs   preview on http://localhost:8080
// On GitHub Actions (optional workflow) it also assembles _site/ for actions/upload-pages-artifact.
// Edit content/profile.json for the home page and CV, add Markdown files to content/posts/ for the blog.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, cpSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { renderScheme } from "./scheme.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const OUT = root;
const CI = !!process.env.GITHUB_ACTIONS;
const SITE_URL = "https://ruzx.github.io";
const P = JSON.parse(readFileSync(join(root, "content/profile.json"), "utf8"));

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const write = (rel, html) => { const f = join(OUT, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
const fmtDate = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

// ---------------------------------------------------------------- markdown
function inline(s) {
  let t = esc(s);
  t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, alt, src) => `<img src="${src}" alt="${alt}" loading="lazy">`);
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, href) => `<a href="${href}"${/^https?:/.test(href) ? ' rel="noopener"' : ""}>${txt}</a>`);
  t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, "$1<em>$2</em>");
  t = t.replace(/(^|\W)_([^_\n]+)_(?!\w)/g, "$1<em>$2</em>");
  return t;
}
export function markdown(src) {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    const fence = /^```(\w*)/.exec(l);
    if (fence) { const b = []; i++; while (i < lines.length && !lines[i].startsWith("```")) b.push(lines[i++]); i++; out.push(`<pre><code${fence[1] ? ` class="lang-${fence[1]}"` : ""}>${esc(b.join("\n"))}</code></pre>`); continue; }
    const hd = /^(#{1,6})\s+(.*)$/.exec(l);
    if (hd) { const n = Math.min(6, hd[1].length + 1); out.push(`<h${n}>${inline(hd[2])}</h${n}>`); i++; continue; }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { out.push("<hr>"); i++; continue; }
    if (/^\s*\|/.test(l) && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] ?? "")) {
      const row = (r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      let h = "<table><thead><tr>" + row(l).map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead><tbody>"; i += 2;
      while (i < lines.length && /^\s*\|/.test(lines[i])) h += "<tr>" + row(lines[i++]).map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>";
      out.push(h + "</tbody></table>"); continue;
    }
    if (/^\s*([-*+]|\d+\.)\s+/.test(l)) {
      const ol = /^\s*\d+\./.test(l); const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) items.push(`<li>${inline(lines[i++].replace(/^\s*([-*+]|\d+\.)\s+/, ""))}</li>`);
      out.push(ol ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`); continue;
    }
    if (/^>\s?/.test(l)) { const q = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, "")); out.push(`<blockquote>${markdown(q.join("\n"))}</blockquote>`); continue; }
    if (!l.trim()) { i++; continue; }
    if (/^<[a-z]/i.test(l.trim())) { const b = []; while (i < lines.length && lines[i].trim()) b.push(lines[i++]); out.push(b.join("\n")); continue; } // raw HTML block
    const p = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|\s*\||\s*([-*+]|\d+\.)\s|>)/.test(lines[i])) p.push(lines[i++]);
    out.push(`<p>${p.map(inline).join(" ")}</p>`);
  }
  return out.join("\n");
}

function frontMatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  const meta = {};
  if (!m) return { meta, body: text };
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^(\w+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    else v = v.replace(/^["']|["']$/g, "");
    meta[kv[1]] = v;
  }
  return { meta, body: text.slice(m[0].length) };
}

// ---------------------------------------------------------------- layout
const NAV = [["/", "Home"], ["/research/", "Research"], ["/teaching/", "Teaching & tools"], ["/cv/", "CV"], ["/blog/", "Blog"]];
// other languages: content/i18n/<lang>.json (e.g. sv.json) → /<lang>/ home page
const I18N_DIR = join(root, "content/i18n");
const LANGS = existsSync(I18N_DIR) ? readdirSync(I18N_DIR).filter((f) => f.endsWith(".json")).map((f) => ({ code: f.replace(/\.json$/, ""), ...JSON.parse(readFileSync(join(I18N_DIR, f), "utf8")) })) : [];
const GC = P.analytics?.goatcounter?.trim(); // privacy-friendly visitor statistics, off while empty
function page({ title, desc = P.summary, path, body, cls = "", head = "", lang = "en", nav = NAV, langLinks = "", image = "" }) {
  const full = title ? `${title} · ${P.name}` : `${P.name} — ${P.title}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc.slice(0, 200))}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(desc.slice(0, 200))}">
<meta property="og:url" content="${SITE_URL}${path}">
<meta property="og:type" content="${path === "/" ? "profile" : "website"}">
${image || P.photo ? `<meta property="og:image" content="${SITE_URL}${esc(image || P.photo)}">
` : ""}<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">
<link rel="canonical" href="${SITE_URL}${path}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="${esc(P.name)} — blog" href="/feed.xml">
<link rel="stylesheet" href="/assets/site.css">
${path === "/" || LANGS.some((l) => path === `/${l.code}/`) ? [`<link rel="alternate" hreflang="en" href="${SITE_URL}/">`, ...LANGS.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${SITE_URL}/${l.code}/">`)].join("\n") + "\n" : ""}${head}</head>
<body class="${cls}">
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap top-in">
  <a class="logo" href="/">${esc(P.name)}</a>
  <nav>${langLinks}${nav.map(([href, label]) => `<a href="${href}"${path === href || (href !== "/" && path.startsWith(href)) ? ' class="on"' : ""}>${label}</a>`).join("")}</nav>
</div></header>
<main class="wrap" id="main">
${body}
</main>
<footer class="foot"><div class="wrap foot-in"><span>© ${new Date().getFullYear()} ${esc(P.name)}</span><span>${P.links.filter((l) => ["Email", "LinkedIn", "Google Scholar", "ORCID"].includes(l.label)).map((l) => `<a href="${esc(l.url)}">${esc(l.label)}</a>`).join("")}<a href="/feed.xml">RSS</a><a href="/privacy/">Privacy</a></span></div></footer>
<script src="/assets/report.js" data-to="ruzal@kth.se" data-repo="ruzx/ruzx.github.io" defer></script>
${GC ? `<script data-goatcounter="https://${esc(GC)}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>\n` : ""}</body>
</html>`;
}

const initials = P.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2);
const avatar = P.photo ? `<img class="avatar" src="${esc(P.photo)}" alt="${esc(P.name)}">` : `<div class="avatar initials" aria-hidden="true">${esc(initials)}</div>`;
const linkList = (cls = "links") => `<ul class="${cls}">${P.links.filter((l) => l.url && l.text).map((l) => `<li><a href="${esc(l.url)}"${/^https?:/.test(l.url) ? ' rel="me noopener"' : ""}><span class="lk-l">${esc(l.label)}</span> ${esc(l.text)}</a></li>`).join("")}</ul>`;
const linkNames = () => `<ul class="links names">${P.links.filter((l) => l.url).map((l) => `<li><a href="${esc(l.url)}"${/^https?:/.test(l.url) ? ' rel="me noopener"' : ""}>${esc(l.label)}</a></li>`).join("")}</ul>`; // home page: names only, the numbers are in the CV
const doiLink = (d) => d ? ` <a class="doi" href="https://doi.org/${esc(d)}">doi:${esc(d)}</a>` : "";
const authors = (a) => esc(a).replace(/Sitdikov R\.(?: ?R\.)?/g, (m) => `<strong>${m}</strong>`);
// "RSC Adv. 10, 3960–3966" → RSC Adv. 2020, 10, 3960–3966 (journal in italics, year in bold)
const venue = (p) => { const m = /^(.*?[^\d,\s]),?\s+(\d[\d,\s–-]*)$/.exec(p.venue); return `<em>${esc(m ? m[1] : p.venue)}</em> <b class="yr">${p.year}</b>${m ? ", " + esc(m[2]) : ""}.`; };
const pub = (p) => `<li>${authors(p.authors)} “${esc(p.title)}”. ${venue(p)}${doiLink(p.doi)}</li>`;
// learning apps (with "step" in profile.json) are shown as one path: Watch → Practise → Play; the rest as tools
const appsBlock = (apps, T, card) => {
  const steps = apps.filter((a) => a.step), tools = apps.filter((a) => !a.step);
  return `<ol class="path">${steps.map((a, i) => `<li><span class="path-n">${T.step} ${i + 1} · ${esc(a.step)}${i < steps.length - 1 ? ' <span aria-hidden="true">→</span>' : ""}</span>${card(a)}</li>`).join("")}</ol>
${tools.length ? `<h3 class="tools-h">${T.tools}</h3><div class="apps">${tools.map(card).join("")}</div>` : ""}`;
};
// short: icon, name and one line (home page); full: with the description (teaching page)
const appCard = (a, short) => `<a class="app${short ? " short" : ""}" href="${esc(a.url)}"><span class="app-top"><img src="${esc(a.icon)}" alt="" width="46" height="46"><span><span class="app-name">${esc(a.name)}</span><span class="app-tag">${esc(a.tagline)}</span></span></span>${short ? "" : `<p>${esc(a.text)}</p><span class="app-cta">Open ${esc(a.name)} →</span>`}</a>`;
const fullCard = (a) => appCard(a), shortCard = (a) => appCard(a, true);

// ---------------------------------------------------------------- build
// only the generated folders are cleared — sources, apps and your other files stay untouched
const generated = new Set(["cv", "blog", "research", "teaching", ...LANGS.map((l) => l.code)]);
const pageNames = existsSync(join(root, "content/pages")) ? readdirSync(join(root, "content/pages")).filter((f) => f.endsWith(".md")).map((f) => f.replace(/\.md$/, "")) : [];
// cv/, research/, teaching/ only get their index.html rewritten, so files you keep there (e.g. the ChemDraw scheme) survive a build
for (const d of ["blog", ...pageNames]) if (!["chemedit", "chemgame", "explorer", "mechanisms", "papers", "arcade", "assets", "content", ".well-known"].includes(d)) rmSync(join(OUT, d), { recursive: true, force: true });
writeFileSync(join(OUT, ".nojekyll"), ""); // no Jekyll: serve the files exactly as built

// posts
const postDir = join(root, "content/posts");
const posts = (existsSync(postDir) ? readdirSync(postDir) : []).filter((f) => f.endsWith(".md")).map((f) => {
  const { meta, body } = frontMatter(readFileSync(join(postDir, f), "utf8"));
  const date = meta.date || f.slice(0, 10);
  const slug = meta.slug || f.replace(/\.md$/, "").replace(/^\d{4}-\d{2}-\d{2}-/, "");
  const html = markdown(body);
  const excerpt = meta.summary || body.replace(/[#*_`>\[\]()!-]/g, "").split(/\n\s*\n/).map((s) => s.trim()).find((s) => s.length > 40)?.slice(0, 220) || "";
  return { ...meta, date, slug, html, excerpt, tags: Array.isArray(meta.tags) ? meta.tags : meta.tags ? [meta.tags] : [], draft: meta.draft === "true" };
}).filter((p) => !p.draft).sort((a, b) => b.date.localeCompare(a.date));

const postItem = (p) => `<li class="post-item"><time datetime="${p.date}">${fmtDate(p.date)}</time><a href="/blog/${p.slug}/">${esc(p.title)}</a><p>${esc(p.excerpt)}</p></li>`;

const R = P.research;
const slug = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const pubByDoi = new Map(P.publications.map((p) => [p.doi, p]));

// structured data (schema.org) so search engines understand who this is
const sameAs = P.links.filter((l) => /^https?:/.test(l.url)).map((l) => l.url);
const personLd = { "@context": "https://schema.org", "@type": "Person", name: P.name, url: SITE_URL + "/", jobTitle: P.title, image: P.photo ? SITE_URL + P.photo : undefined,
  email: P.links.find((l) => l.url.startsWith("mailto:"))?.url, sameAs, knowsAbout: P.interests,
  worksFor: P.experience[0] ? { "@type": "Organization", name: P.experience[0].org.split(",")[0] } : undefined,
  alumniOf: P.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.org })),
  address: { "@type": "PostalAddress", addressLocality: P.location.split(",")[0], addressCountry: P.location.split(",").pop().trim() } };
const appsLd = P.apps.map((a) => ({ "@context": "https://schema.org", "@type": "WebApplication", name: a.name, url: SITE_URL + a.url, description: a.text, applicationCategory: "EducationalApplication", operatingSystem: "Any (web browser)", isAccessibleForFree: true, author: { "@type": "Person", name: P.name } }));
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>\n`;

// home
const EN = { lang: "en", about: "About", cv: "Full CV →", research: "Research", researchMore: "Research overview →", apps: "Educational apps", learn: "Learn organic chemistry", step: "Step", tools: "Tools for teaching and lab work",
  learnIntro: "Three sites that work together: watch a mechanism, push the arrows yourself, then play. Each one links to the next.",
  appsMore: "What each tool does →",
  appsIntro: "Free tools made mainly for teaching and learning chemistry — for students, teachers and anyone curious. They run in the browser and install as offline apps on Windows, macOS, Android and iOS (use the browser's <em>Install</em> or <em>Add to Home Screen</em>).",
  pubs: "Selected publications", allPubs: "All {n} publications →", blog: "Latest from the blog", allPosts: "All posts →" };
function homeBody(T, X = {}) {
  const title = X.title || P.title, summary = X.summary || P.summary, interests = X.interests || P.interests, vision = X.vision || R?.vision;
  const apps = P.apps.map((a) => ({ ...a, ...(X.apps?.[a.name] || {}) }));
  return `
${X.note ? `<p class="lang-note">${esc(X.note)}</p>` : ""}
<section class="hero">
  ${avatar}
  <div>
    <h1>${esc(P.name)}</h1>
    <p class="role">${esc(title)}</p>
    <p class="loc">${esc(X.location || P.location)}</p>
    ${linkNames()}
  </div>
</section>
<section><h2>${T.about}</h2><p class="lead">${esc(summary)}</p>
<ul class="tags">${interests.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
<p><a class="btn" href="/cv/">${T.cv}</a></p></section>
${R ? `<section><h2>${T.research}</h2><p>${esc(vision)}</p>
<div class="themes">${R.themes.map((t, i) => `<a class="theme" href="/research/#${slug(t.title)}"><span class="theme-t">${esc(X.themes?.[i] || t.title)}</span><span class="theme-p">${esc(X.periods?.[i] || t.period)}</span></a>`).join("")}</div>
<p><a class="btn" href="/research/">${T.researchMore}</a></p></section>` : ""}
<section><h2>${T.learn}</h2><p class="muted">${T.learnIntro}</p>
${appsBlock(apps, T, shortCard)}
<p><a class="btn" href="/teaching/">${T.appsMore}</a></p></section>
<section><h2>${T.pubs}</h2><ol class="pubs">${P.publications.filter((p) => p.selected).map(pub).join("")}</ol>
<p><a href="/cv/#publications">${T.allPubs.replace("{n}", P.publications.length)}</a></p></section>
${posts.length ? `<section><h2>${T.blog}</h2><ul class="posts">${posts.slice(0, 3).map(postItem).join("")}</ul><p><a href="/blog/">${T.allPosts}</a></p></section>` : ""}
`;
}
const langSwitch = (here) => [["en", "/", "English"], ...LANGS.map((l) => [l.code, `/${l.code}/`, l.languageName || l.code])].filter(([c]) => c !== here).map(([c, href, name]) => `<a href="${href}" hreflang="${c}" lang="${c}" class="lang">${esc(name)}</a>`).join("");
write("index.html", page({ path: "/", head: ld(personLd), body: homeBody(EN), langLinks: LANGS.length ? langSwitch("en") : "" }));
for (const L of LANGS) {
  write(`${L.code}/index.html`, page({ path: `/${L.code}/`, lang: L.code, title: L.pageTitle, desc: L.summary || P.summary, head: ld(personLd),
    nav: NAV.map(([href, label]) => [href === "/" ? `/${L.code}/` : href, L.nav?.[label] || label]), langLinks: langSwitch(L.code),
    body: homeBody({ ...EN, ...L.ui }, L) }));
}

// research
if (R) write("research/index.html", page({ title: "Research", desc: R.vision, path: "/research/", body: `
<h1>Research</h1>
<p class="lead">${esc(R.vision)}</p>
${existsSync(join(root, "content/pages/research-statement.md")) ? `<p><a class="btn" href="/research-statement/">Research statement →</a></p>` : ""}
<section><h2>Research themes</h2>
${R.themes.map((t) => `<article class="theme-full" id="${slug(t.title)}">
  <div class="theme-head"><h3>${esc(t.title)}</h3><span class="theme-p">${esc(t.period)}</span></div>
  ${t.image ? `<img class="theme-img" src="${esc(t.image)}" alt="" loading="lazy">` : ""}
  <p>${esc(t.text)}</p>
  ${t.methods?.length ? `<ul class="tags">${t.methods.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}
  ${t.dois?.length ? `<ol class="pubs small">${t.dois.map((d) => pubByDoi.get(d)).filter(Boolean).map(pub).join("")}</ol>` : ""}
</article>`).join("")}
</section>
<section><h2>Fellowships &amp; grants</h2><ul class="awards">${P.awards.map((a) => `<li><span class="aw-y">${esc(a.year)}</span><span><strong>${esc(a.name)}</strong> — ${esc(a.detail)}</span></li>`).join("")}</ul></section>
${R.environments?.length ? `<section><h2>Research environments</h2><p class="muted">Groups I have worked in.</p><ul class="envs">${R.environments.map((e) => `<li><strong>${esc(e.group)}</strong><span>${esc(e.place)}</span></li>`).join("")}</ul></section>` : ""}
<p class="btns"><a class="btn" href="/cv/#publications">All ${P.publications.length} publications →</a> <a class="btn" href="/teaching/">Teaching &amp; tools →</a></p>` }));

// CV
const entry = (e, title, sub) => `<article class="entry"><div class="entry-head"><div><h3>${esc(title)}</h3><div class="entry-org">${esc(sub)}</div></div><div class="entry-meta">${esc(e.dates)}<br>${esc(e.place)}</div></div>${e.points?.length ? `<ul>${e.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</article>`;
write("cv/index.html", page({ title: "CV", path: "/cv/", cls: "cv", body: `
<section class="cv-head">
  ${avatar}
  <div><h1>${esc(P.name)}</h1><p class="role">${esc(P.title)}</p><p class="loc">${esc(P.location)}</p>${linkList("links inline")}</div>
  <button class="btn print-btn" onclick="window.print()">Print / PDF</button>
</section>
<nav class="cv-nav" aria-label="Sections">${[["profile", "Profile"], ["competencies", "Competencies"], ["experience", "Experience"], ["education", "Education"], ["publications", "Publications"], ["awards", "Awards"]].map(([id, n]) => `<a href="#${id}">${n}</a>`).join("")}</nav>
${renderScheme(P)}
<section id="profile"><h2>Profile</h2><p>${esc(P.summary)}</p></section>
<section id="competencies"><h2>Core competencies</h2><dl class="skills">${P.competencies.map((c) => `<dt>${esc(c.area)}</dt><dd>${esc(c.items)}</dd>`).join("")}</dl></section>
<section id="experience"><h2>Experience</h2>${P.experience.map((e) => entry(e, e.role, e.org)).join("")}</section>
<section id="education"><h2>Education</h2>${P.education.map((e) => entry(e, e.degree, e.org)).join("")}</section>
<section id="publications"><h2>Publications</h2><ol class="pubs" reversed>${P.publications.map(pub).join("")}</ol></section>
<section id="awards"><h2>Honours &amp; awards</h2><ul class="awards">${P.awards.map((a) => `<li><span class="aw-y">${esc(a.year)}</span><span><strong>${esc(a.name)}</strong> — ${esc(a.detail)}, ${esc(a.place)}</span></li>`).join("")}</ul></section>
` }));

// teaching & tools
write("teaching/index.html", page({ title: "Teaching & tools", desc: "Free, open teaching tools for organic and analytical chemistry: " + P.apps.map((a) => a.name).join(", ") + ".", path: "/teaching/", head: appsLd.map(ld).join(""), body: `
<h1>Teaching &amp; tools</h1>
<p class="lead">Free tools for students, teachers and anyone learning chemistry. Everything runs in the browser, works offline and keeps your data on your device — use them in lectures, labs and self-study.</p>
<h2>${EN.learn}</h2><p class="muted">${EN.learnIntro}</p>
${appsBlock(P.apps, EN, fullCard)}
<p class="muted small">${EN.appsIntro}</p>
${R?.teaching?.length ? `<section><h2>Teaching &amp; supervision</h2><ul class="plain">${R.teaching.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${existsSync(join(root, "content/pages/teaching-statement.md")) ? `<p><a class="btn" href="/teaching-statement/">Teaching statement →</a></p>` : ""}</section>` : ""}
${existsSync(join(root, "content/pages/chemedit-guide.md")) ? `<section><h2>ChemEdit guide</h2><p>Which version to use (Obsidian plugin, web app or desktop app), and short how-to pages for drawing, the lab notebook, the inventory and sharing.</p><p><a class="btn" href="/chemedit-guide/">ChemEdit guide →</a></p></section>` : ""}
${existsSync(join(root, "content/pages/lab-tools.md")) ? `<section><h2>Lab tools</h2><p>3D-printable vial racks and an NMR tube stand for the organic chemistry lab, and a generator that makes a rack for any vial or tube size.</p><p><a class="btn" href="/lab-tools/">Lab tools →</a></p></section>` : ""}
<section><h2>Using these in your course</h2><p>You are welcome to use the tools in teaching. Feedback, bug reports and ideas for new modules are very welcome — <a href="${esc(P.links.find((l) => l.url.startsWith("mailto:"))?.url || "/")}">write to me</a> or open an issue on <a href="https://github.com/ruzx">GitHub</a>.</p></section>` }));

// blog
write("blog/index.html", page({ title: "Blog", path: "/blog/", body: `
<h1>Blog</h1>
<p class="muted">Notes on chemistry, electrosynthesis, lab software and teaching. <a href="/feed.xml">RSS feed</a>.</p>
<ul class="posts">${posts.map(postItem).join("") || "<li>No posts yet.</li>"}</ul>` }));
for (const p of posts) {
  write(`blog/${p.slug}/index.html`, page({ title: p.title, desc: p.excerpt || p.title, path: `/blog/${p.slug}/`, image: p.image || "", body: `
<article class="post">
  <header><h1>${esc(p.title)}</h1><p class="muted"><time datetime="${p.date}">${fmtDate(p.date)}</time>${p.tags.length ? " · " + p.tags.map(esc).join(", ") : ""}</p></header>
  ${p.html}
  <footer class="post-foot"><a href="/blog/">← All posts</a></footer>
</article>` }));
}

// simple pages: content/pages/<slug>.md → /<slug>/
const pageDir = join(root, "content/pages");
const pages = (existsSync(pageDir) ? readdirSync(pageDir) : []).filter((f) => f.endsWith(".md")).map((f) => {
  const { meta, body } = frontMatter(readFileSync(join(pageDir, f), "utf8"));
  const slugName = meta.slug || f.replace(/\.md$/, "");
  write(`${slugName}/index.html`, page({ lang: meta.lang || "en", title: meta.title || slugName, desc: meta.summary || meta.title || slugName, path: `/${slugName}/`, body: `
<article class="post"><header><h1>${esc(meta.title || slugName)}</h1>${meta.updated ? `<p class="muted">${meta.lang ? meta.updated : `Last updated ${fmtDate(meta.updated)}`}</p>` : ""}</header>
${markdown(body)}${slugName === "privacy" && GC ? markdown(`## Visitor statistics on the rest of this site\n\nThe ordinary pages of this site (home, research, teaching, CV, blog, lab tools, the ChemEdit guide, the Instruments Explorer and the reaction mechanisms — not the ChemEdit, ChemGame and Paperflask apps) count visits with [GoatCounter](https://www.goatcounter.com/), a privacy-friendly service. It uses no cookies and stores no personal data or IP addresses; it only counts page views, referring sites, browser type, screen size and country.`) : ""}</article>` }));
  return slugName;
});
for (const d of pages) generated.add(d);

// RSS + sitemap + 404
write("feed.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${esc(P.name)} — blog</title><link>${SITE_URL}/blog/</link><description>${esc(P.title)}</description>
${posts.map((p) => `<item><title>${esc(p.title)}</title><link>${SITE_URL}/blog/${p.slug}/</link><guid>${SITE_URL}/blog/${p.slug}/</guid><pubDate>${new Date(p.date + "T12:00:00Z").toUTCString()}</pubDate><description>${esc(p.excerpt)}</description></item>`).join("\n")}
</channel></rss>`);
const mechanismPages = (() => { // the reaction pages of the mechanism site (mechanisms/assets/data.js lists them)
  const f = join(root, "mechanisms/assets/data.js");
  if (!existsSync(f)) return [];
  try { const s = readFileSync(f, "utf8"); return ["/mechanisms/", ...JSON.parse(s.slice(s.indexOf("=") + 1).trim().replace(/;$/, "")).reactions.map((r) => `/mechanisms/${r.slug}/`)]; } catch { return []; }
})();
const explorerPages = existsSync(join(root, "explorer")) ? ["/explorer/", ...readdirSync(join(root, "explorer")).filter((f) => f.endsWith(".html") && f !== "index.html" && f !== "roadmap.html").map((f) => `/explorer/${f}`)] : [];
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["/", ...LANGS.map((l) => `/${l.code}/`), "/research/", "/teaching/", "/cv/", "/blog/", "/chemedit/", "/chemgame/", "/arrowlab/", ...(existsSync(join(root, "papers")) ? ["/papers/"] : []), ...explorerPages, ...mechanismPages, ...pages.map((p) => `/${p}/`), ...posts.map((p) => `/blog/${p.slug}/`)].map((u) => `<url><loc>${SITE_URL}${u}</loc></url>`).join("")}</urlset>`);
write("404.html", page({ title: "Not found", path: "/404.html", body: `<h1>Page not found</h1><p><a href="/">Back to the home page</a></p>` }));

// redirects for moved pages: content/redirects.json  { "/old/path/": "/new/path/" }
const redirFile = join(root, "content/redirects.json");
const redirects = existsSync(redirFile) ? JSON.parse(readFileSync(redirFile, "utf8")) : {};
for (const [from, to] of Object.entries(redirects)) {
  const rel = from.replace(/^\/|\/$/g, "");
  if (!rel || existsSync(join(OUT, rel, "index.html")) && !readFileSync(join(OUT, rel, "index.html"), "utf8").includes('http-equiv="refresh"')) continue; // never overwrite a real page
  write(`${rel}/index.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved</title><meta http-equiv="refresh" content="0; url=${esc(to)}"><link rel="canonical" href="${esc(to)}"><script>location.replace(${JSON.stringify(to)})</script></head><body><p>This page has moved to <a href="${esc(to)}">${esc(to)}</a>.</p></body></html>`);
}

// the Explorer and the mechanism animations are copied in from other folders, so their pages get the visitor counter here (printable sheets are not counted)
const counterTag = /[ \t]*<script data-goatcounter=[^>]*><\/script>\r?\n?/g;
const counterPages = (d) => !existsSync(d) ? [] : readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (["assets", "handouts"].includes(e.name) ? [] : counterPages(join(d, e.name))) : e.name.endsWith(".html") && e.name !== "worksheet.html" ? [join(d, e.name)] : []);
for (const f of [...counterPages(join(root, "explorer")), ...counterPages(join(root, "mechanisms"))]) {
  const old = readFileSync(f, "utf8"), clean = old.replace(counterTag, ""), i = clean.toLowerCase().lastIndexOf("</body>");
  const now = GC && i >= 0 ? `${clean.slice(0, i)}<script data-goatcounter="https://${esc(GC)}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>\n${clean.slice(i)}` : clean;
  if (now !== old) writeFileSync(f, now);
}
{ // the mechanism site keeps its pages in the browser; a new version name makes returning visitors get the pages with (or without) the counter
  const f = join(root, "mechanisms/sw.js");
  if (existsSync(f)) {
    const old = readFileSync(f, "utf8"), now = old.replace(/(const VERSION = '[^'-]*)(?:-gc)?'/, (_, v) => `${v}${GC ? "-gc" : ""}'`);
    if (now !== old) writeFileSync(f, now);
  }
}

if (CI) {
  const site = join(root, "_site");
  rmSync(site, { recursive: true, force: true });
  mkdirSync(site);
  for (const e of readdirSync(root)) if (![".git", ".github", "node_modules", "_site"].includes(e)) cpSync(join(root, e), join(site, e), { recursive: true });
}
console.log(`Built: index.html, cv/, blog/ (${posts.length} post${posts.length === 1 ? "" : "s"}), feed.xml, sitemap.xml · apps: ${["chemedit", "chemgame", "explorer", "mechanisms", "papers"].filter((a) => existsSync(join(root, a))).join(", ") || "none"}`);
