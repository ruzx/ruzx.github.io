// Copies the OrgChem Instruments Explorer into ./explorer/ and adds a small link back to the home page.
// The source folder is never changed.   Usage: npm run explorer   (or set EXPLORER_DIR=C:\path\to\Orgcheminstruments)
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync, statSync } from "fs";
import { join, dirname } from "path";
import { homedir } from "os";
import { fileURLToPath } from "url";
import { applyAdditions } from "./explorer-additions.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const candidates = [
  process.env.EXPLORER_DIR,
  join(homedir(), "Obsidian/S_O/Reviews/review_folder_to_sync_with_colleague/Orgcheminstruments"),
  join(root, "../Orgcheminstruments"),
].filter(Boolean);
const src = candidates.find((d) => existsSync(join(d, "index.html")));
if (!src) { console.error("Explorer not found. Set EXPLORER_DIR to the Orgcheminstruments folder."); process.exit(1); }

const out = join(root, "explorer");
const skip = new Set(["ROADMAP.md", "roadmap.html", "README.md", ".obsidian", ".git"]); // internal notes stay private
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true, filter: (p) => !skip.has(p.split(/[\\/]/).pop()) });

applyAdditions(out); // virtual lab and speed changes (explorer-additions/)

const TAG = '<script src="/assets/explorer-home.js" defer></script>';
let n = 0;
const walk = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f);
  if (statSync(p).isDirectory()) return walk(p);
  if (!f.endsWith(".html")) return;
  let h = readFileSync(p, "utf8");
  if (!h.includes(TAG) && /<\/body>/i.test(h) && !/handouts[\\/]/.test(p)) { h = h.replace(/<\/body>/i, `${TAG}\n</body>`); n++; }
  writeFileSync(p, h);
});
walk(out);
console.log(`Explorer copied from ${src} → explorer/ (${n} pages linked to the home page)`);
