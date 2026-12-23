// npm run papers — collects the last 14 days of papers and the addresses of their graphical abstracts for the Paperflask page.
// GitHub runs it every few hours (.github/workflows/papers.yml) and keeps the result in the branch "papers-data",
// so the main branch never changes by itself. Run by hand, it refreshes papers/data/latest.json, the copy that comes with the page.
//   node papers-snapshot.mjs [output file]
import { writeFileSync, readFileSync, mkdirSync, existsSync } from "fs";
import { dirname } from "path";
import { fetchNew, merge, FEEDS, picturesIn, fetchPictures } from "./papers/core.js";
const out = process.argv[2] || "papers/data/latest.json";

let all = [];
await fetchNew(Date.now() - 14 * 864e5, (batch, p, total) => { all = merge(all, batch); console.log(`page ${p + 1} · ${total} records · ${all.length} papers kept`); });
if (all.length < 50) throw new Error("Too few papers came back; the old file was kept.");

// feeds hold only the newest articles, so addresses found on earlier runs are kept
let pictures = {};
try {
  if (process.env.GITHUB_REPOSITORY) pictures = (await (await fetch(`https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY}/papers-data/latest.json`)).json()).pictures || {};
  else if (existsSync(out)) pictures = JSON.parse(readFileSync(out, "utf8")).pictures || {};
} catch { /* first run */ }
for (const f of FEEDS) {
  let got = {};
  try { const r = await fetch(f); if (r.ok) got = picturesIn((await r.text()).split(/<item[\s>]/).slice(1)); } catch { /* below */ }
  const how = Object.keys(got).length ? "feed" : "rss2json";
  if (how === "rss2json") got = await fetchPictures([f]);
  Object.assign(pictures, got);
  console.log(`${Object.keys(got).length} pictures (${how}) · ${f}`);
}
const have = new Set(all.map((p) => p.d.toLowerCase()));
pictures = Object.fromEntries(Object.entries(pictures).filter(([d]) => have.has(d)));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ made: Date.now(), papers: all, pictures }));
console.log(`${out}: ${all.length} papers, ${Object.keys(pictures).length} pictures from feeds`);
