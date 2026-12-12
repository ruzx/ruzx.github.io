// Copies the "Arrow by Arrow" mechanism-animation site into ./mechanisms/.
// Only the finished site/ folder is copied, never the kit (mechvid, cdxmorph, blender) or the sources.
// The source folder is never changed.   Usage: npm run mechanisms   (or set MECHANISMS_DIR=C:\path\to\site)
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, readdirSync } from "fs";
import { join, dirname } from "path";
import { homedir } from "os";
import { fileURLToPath } from "url";

const root = dirname(fileURLToPath(import.meta.url));
const candidates = [
  process.env.MECHANISMS_DIR,
  join(homedir(), "Obsidian/S_O/Common/Organic chemsitry mechanism animations/site"),
  join(root, "../Organic chemsitry mechanism animations/site"),
].filter(Boolean);
const src = candidates.find((d) => existsSync(join(d, "index.html")) && existsSync(join(d, "assets/data.js")));
if (!src) { console.error("Mechanism site not found. Run build_site.py first, or set MECHANISMS_DIR to its site folder."); process.exit(1); }

// the library (assets/data.js) says which reactions are published; old or skipped folders are left out
const data = readFileSync(join(src, "assets/data.js"), "utf8");
const slugs = JSON.parse(data.slice(data.indexOf("=") + 1).trim().replace(/;$/, "")).reactions.map((r) => r.slug);

const out = join(root, "mechanisms");
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of ["index.html", "review.html", "manifest.webmanifest", "sw.js"]) if (existsSync(join(src, f))) cpSync(join(src, f), join(out, f));
cpSync(join(src, "assets"), join(out, "assets"), { recursive: true });
const missing = [];
for (const s of slugs) {
  if (!existsSync(join(src, s, "index.html"))) { missing.push(s); continue; }
  mkdirSync(join(out, s));
  for (const f of ["index.html", "video.mp4", "poster.jpg", "thumb.jpg", "animation.gif", "worksheet.html"]) if (existsSync(join(src, s, f))) cpSync(join(src, s, f), join(out, s, f));
}

const noLink = ["index.html", "review.html", ...slugs.map((s) => `${s}/index.html`)]
  .filter((p) => existsSync(join(out, p)) && !readFileSync(join(out, p), "utf8").includes("https://ruzx.github.io/"));
const left = readdirSync(src).filter((d) => !["assets", ...slugs].includes(d) && !d.includes("."));
console.log(`Mechanisms copied from ${src} → mechanisms/ (${slugs.length - missing.length} reactions)`);
if (left.length) console.log(`  not published (not in the library): ${left.join(", ")}`);
if (missing.length) console.log(`  WARNING: in the library but no page: ${missing.join(", ")}`);
if (noLink.length) console.log(`  WARNING: no link back to ruzx.github.io on ${noLink.length} page(s) — check "home_url" in site_config.json and rebuild`);
