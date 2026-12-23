// npm run papers — saves the last 14 days of papers to papers/data/latest.json, so the Paperflask page opens with content at once.
// The page itself then asks Crossref only for what is newer. Run it before a push if you like; it is optional.
import { writeFileSync, mkdirSync } from "fs";
import { fetchNew, merge } from "./papers/core.js";
let all = [];
await fetchNew(Date.now() - 14 * 864e5, (batch, p, total) => { all = merge(all, batch); console.log(`page ${p + 1} · ${total} records · ${all.length} papers kept`); });
if (all.length < 50) throw new Error("Too few papers came back; the old file was kept.");
mkdirSync("papers/data", { recursive: true });
writeFileSync("papers/data/latest.json", JSON.stringify({ made: Date.now(), papers: all }));
console.log(`papers/data/latest.json: ${all.length} papers`);
