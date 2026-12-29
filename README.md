# ruzx.github.io

Personal site of Ruzal Sitdikov: profile, CV, blog, plus two free educational web apps. No dependencies, only Node.

| URL | What | Source |
|---|---|---|
| `/` | Home: profile, apps, selected publications, latest posts | `content/profile.json` |
| `/cv/` | Full CV (Print / PDF button) | `content/profile.json` |
| `/blog/` | Blog + RSS (`/feed.xml`) | `content/posts/*.md` |
| `/chemedit/` | ChemEdit: structure editor + ELN (PWA) | built from the `chemeditnew` repo |
| `/chemedit-guide/` | ChemEdit guide: which version, drawing, notebook, inventory, sharing | `content/pages/chemedit-guide*.md` |
| `/chemedit-guide/zh/`, `es`, `ja`, `hi` | the guide on one page in Chinese, Spanish, Japanese, Hindi (`lang:` in the page header sets the language) | `content/pages/chemedit-guide-<language>.md` |
| `/elnviewer.html` | Page behind *Share link* in the ChemEdit plugins | built in `ChemEdit-Universal` with `npm run viewer -- <this folder>` |
| `/chemgame/` | ChemGame: organic chemistry learning games (PWA) | built from the `chemeditnew` repo |
| `/explorer/` | OrgChem Instruments Explorer | copied by `npm run explorer`; the simulator, the virtual lab and the speed fixes are in `explorer-additions/` and are put back after every copy |
| `/mechanisms/` | Arrow by Arrow: animated reaction mechanisms (PWA) | copied by `npm run mechanisms` from `Obsidian/S_O/Common/Organic chemsitry mechanism animations/site` |
| `/papers/` | Paperflask: new organic chemistry papers by topic (PWA) | edit here; journals and topics are at the top of `papers/core.js` |
| `/lab-tools/` | 3D-printable racks and a rack generator | `content/pages/lab-tools.md`, `assets/lab-tools/` |
| `/arrowlab/` | Arrow Lab: draw-the-arrows practice (PWA) | its own repo `ruzx/arrowlab`, served by GitHub Pages at this address (nothing to copy) |
| `assets/family.js` | the Watch → Practise → Play bar at the top of all teaching sites | edit here; loaded by Arrow by Arrow, Arrow Lab, ChemGame and the Explorer |

## How it is published

`npm run build` writes the finished pages (`index.html`, `cv/`, `blog/`, `feed.xml`, `sitemap.xml`, `404.html`) straight into this folder. GitHub Pages serves them as they are.

- Settings → Pages → Source: **Deploy from a branch**, branch `main`, folder `/ (root)`.
- No workflow is needed. The `.nojekyll` file makes GitHub skip Jekyll.

So after every change: **build → commit → push.**

```bash
npm run build      # regenerate the pages after editing content/
npm run dev        # build + preview at http://localhost:8080
npm run site       # rebuild ChemEdit + ChemGame from chemeditnew, copy them here, rebuild pages
npm run papers     # optional: refresh the paper list that Paperflask shows first
npm run mechanisms # copy the mechanism-animation site (site/ only, never the kit) into mechanisms/, rebuild pages
```

`npm run site` finds `chemeditnew` automatically: next to this folder, in `~/projectstest/` or in `~/Documents/GitHub/`. If it's somewhere else, run `set CHEMEDIT_DIR=C:\path\to\chemeditnew` first.

## Editing

- **CV / home page:** `content/profile.json`.
  - It holds the summary, links, competencies, experience, education, publications, awards and apps.
  - `"selected": true` puts a publication on the home page.
  - Photo: save it as `assets/profile.jpg` and set `"photo": "/assets/profile.jpg"`.
- **Blog post:** add `content/posts/YYYY-MM-DD-slug.md`, then run `npm run build`:
  ```markdown
  ---
  title: My post title
  date: 2026-12-01
  tags: [electrochemistry, teaching]
  summary: One sentence for the list (optional).
  ---
  Text in **Markdown**: headings, lists, links, images (put them in assets/), code, tables, quotes.
  ```
- Other files in this repo (for example `app.html`) are left untouched and stay reachable at their URLs.
- Moved a page? Add `"/old/url/": "/new/url/"` to `content/redirects.json` and rebuild.
- `arcade/` is the old address of ChemGame. It now only redirects to `/chemgame/`, and you can delete it whenever you like.

## Notes

- Paperflask asks Crossref for new papers directly from the browser; there is no server. Every 3 hours GitHub runs `.github/workflows/papers.yml`, which collects papers and the addresses of graphical abstracts into the separate branch `papers-data`. Never merge that branch into `main`. After editing its files, change `VERSION` in `papers/sw.js`.
- Each app has its own service worker and cache. Installed apps update themselves after you push a new build.
- The phone number and street address from the CV are deliberately not on the public site.
