// Shared by the page (app.js) and the snapshot script (../papers-snapshot.mjs).
// Edit JOURNALS and TOPICS here; nothing else needs to change.

// [ISSN, short name, options]  broad: keep only papers that match a topic · free: every article is free to read
export const JOURNALS = [
  ["1520-5126", "JACS"], ["1521-3773", "Angew. Chem."], ["1755-4349", "Nat. Chem."], ["2520-1158", "Nat. Catal."],
  ["2731-0582", "Nat. Synth."], ["1476-4687", "Nature", { broad: 1 }], ["1095-9203", "Science", { broad: 1 }],
  ["2041-1723", "Nat. Commun.", { broad: 1, free: 1 }], ["2375-2548", "Sci. Adv.", { broad: 1, free: 1 }], ["2451-9294", "Chem"],
  ["2155-5435", "ACS Catal."], ["2374-7951", "ACS Cent. Sci.", { free: 1 }], ["2691-3704", "JACS Au", { free: 1 }],
  ["2041-6539", "Chem. Sci.", { free: 1 }], ["1523-7052", "Org. Lett."], ["1520-6904", "J. Org. Chem."],
  ["1364-548X", "Chem. Commun."], ["1463-9270", "Green Chem."], ["2052-4129", "Org. Chem. Front."], ["1477-0539", "Org. Biomol. Chem."],
  ["1615-4169", "Adv. Synth. Catal."], ["1521-3765", "Chem. Eur. J."], ["1099-0690", "Eur. J. Org. Chem."], ["2196-0216", "ChemElectroChem", { free: 1 }],
  ["1437-2096", "Synlett"], ["1437-210X", "Synthesis"], ["1860-5397", "Beilstein J. Org. Chem.", { free: 1 }], ["1520-6041", "Organometallics"],
  ["1520-586X", "Org. Process Res. Dev."], ["1520-4804", "J. Med. Chem."], ["1520-6890", "Chem. Rev."], ["1520-4898", "Acc. Chem. Res."],
  ["1460-4744", "Chem. Soc. Rev."], ["2397-3358", "Nat. Rev. Chem."],
];
export const PREPRINT = "ChemRxiv";
export const FREE = new Set([PREPRINT, ...JOURNALS.filter((j) => j[2]?.free).map((j) => j[1])]);
const BROAD = new Set(JOURNALS.filter((j) => j[2]?.broad).map((j) => j[1]));
const BY_ISSN = new Map(JOURNALS.map((j) => [j[0], j[1]]));

// Energy-storage and materials papers share many words with synthesis; "not" keeps them out of the synthetic topics.
const ENERGY = /batter|supercapacitor|lithium[- ](ion|metal|sulfur)|zinc[- ]ion|sodium[- ]ion|solar cell|photovoltaic|perovskite|fuel cell|electrolyte|hydrogen evolution|oxygen (evolution|reduction)|water (splitting|oxidation)|(CO2|carbon dioxide|nitrate|nitrogen) (electro)?reduction|CO2 electro|electro\w* (of|for) (CO2|CO|nitrate|nitrogen|ammonia|urea)|(CO2|nitrate|nitrogen|nitrite|ammonia|water|seawater|brine|CO) (electro|fixation|conversion|methanation|hydrogenation)|electrocatalysts?\b|gas diffusion|photocorm|H2O2|hydrogen (generation|production)|hydrogen peroxide|pollutant|photo\w*degradation|MXene|electrochrom|chemiluminesc|sensor|anode|cathode|\bMOFs?\b|bioelectro/i;
// t = searched in the title, a = searched in the abstract as well (stricter wording)
export const TOPICS = [
  { id: "electro", name: "Electrochemistry", t: /electro(-?organic|synthe|cataly|oxidati|reducti|chemical)|electroly(sis|tic)|anodic|cathodic/i, a: /electrosynthe|electro-?organic|paired electrolysis|constant[- ]current electrolysis|undivided cell|electro(chemical|catalytic|reductive|oxidative)(ly)? [^.]{0,40}(coupling|functionali[sz]ation|synthesis of|cycli[sz]ation|carboxylation|alkylation|arylation|amination)/i, not: ENERGY },
  { id: "photo", name: "Photochemistry", t: /photo(redox|cataly|chemi|induc|indue|driven|electro)|visible[- ]light|light[- ](driven|induced|mediated)|energy transfer cataly/i, a: /photoredox|visible[- ]light[- ](induced|mediated|driven|promoted)|metallaphoto/i, not: ENERGY },
  { id: "ch", name: "C–H functionalisation", t: /C[-–−‐─(][^ ]{0,8}H (bond )?(activation|functionali|aryl|alkyl|alken|alkyn|amin|amid|oxid|oxygen|hydroxyl|acylox|halogen|fluorin|borylation|insertion|cleavage|thiolation|carboxyl|annulation)|hydrogen[- ]atom transfer|remote functionali/i, a: /C\s?(\(sp\s?[23]\s?\))?[-–−‐─]\s?H (bond )?(activation|functionali[sz]ation|arylation|alkylation|amination|borylation|oxidation)/i },
  { id: "nickel", name: "Nickel & cross-coupling", t: /nickel|\bNi[-–‐−/ ]?(cata|\(|photo|H\b)|\/Ni\b|cross[- ](electrophile|coupling)|suzuki|negishi|kumada|buchwald|heck reaction|sonogashira/i, a: /nickel[- ]cataly|ni[- ]cataly|cross-electrophile|suzuki[-–]miyaura|palladium-catalyzed cross/i, not: ENERGY },
  { id: "sulfur", name: "Sulfur chemistry", t: /sul(f|ph)(oni|oxi|in|on|en|il|am|id|ur|enyl)|thianthren|\bthi(ol|oether|oester|oacid|ocarb|osul|oglyc|ocyan|iran|yl|iol)|thiol|dithi(o|an)|\bSuFEx\b|\bS\(VI\)|DMSO/i, a: /sulfonium salt|thianthrenium|sulfoxonium|sulfoximine|sulfinate|sulfilimine|sulfonyl fluoride|organosulfur/i, not: /batter|lithium[- ]sulfur|cathode|anode|electrolyte|perovskite|MXene|disulfide bond|disulfide connect|desulfuri|sulfur reduction|protein|iron[-–]sulfur|persulfate|polyethersul/i },
  { id: "label", name: "Late-stage & isotope labelling", t: /late[- ]stage (func|modif|divers|alkyl|aryl|fluor|C|meth|ed)|deuter|triti(um|at)|isotop(e|ic)(ally)?[- ](label|exchange)|\bCD\W{0,6}3\b|1[34]C[- ]label|radiolabel|radiofluor/i, a: /late[- ]stage (functionali|modification|diversification)|deuterium incorporation|hydrogen isotope exchange|isotopic labell?ing/i },
  { id: "asym", name: "Asymmetric catalysis", t: /enantio|asymmetric (synth|cataly|hydro|total|allyl|alkyl|aryl|additi|cyclo|reduc)|atropo|stereo(selective|divergent|convergent)|chiral (ligand|phosph|catal|cataly)|organocataly/i, a: /enantioselectiv|enantiomeric (excess|ratio)|up to >?\d\d% ee/i },
  { id: "total", name: "Total synthesis", t: /total synthes|formal synthesis|synthesis of \([+–−-]|natural product synthesis|biomimetic synthesis/i, a: /total synthes(is|es) of|longest linear sequence/i },
  { id: "bio", name: "Biocatalysis", t: /biocataly|enzymatic|chemoenzym|directed evolution|artificial (metallo)?enzyme|ketoreductase|transaminase|ene[- ]reductase|photoenzym/i, a: /biocataly|chemoenzymatic|directed evolution/i },
  { id: "supra", name: "Supramolecular chemistry", t: /supramolec|host[-–— ]guest|macrocycl|calix|pillar\[|pillararene|rotaxane|catenane|cucurbit|cyclodextrin|molecular (cage|recognition|machine)|self[- ]assembl/i, a: /host[-–]guest|calix\[|pillar\[|cucurbit\[|rotaxane/i },
  { id: "sugar", name: "Carbohydrates", t: /glyco(s|n|c|d|p|lipid)|glycan|carbohydrate|saccharide|\bsugar|mannos|glucos(e|yl|am|id)|galactos|sialic|sialid|sialyl/i, a: /glycosyl donor|glycosylation reaction|oligosaccharide synthesis|unprotected (sugars|carbohydrates)/i, not: /glucose-dependent|glycoprotein|glucosinolate/i },
  { id: "auto", name: "Flow, screening & machine learning", t: /continuous[- ]flow|in flow\b|flow (chemistry|synthesis|reactor)|high[- ]throughput exp|bayesian opt|self-driving|retrosynth|automated (synth|reaction|optimi)|scale[- ]up|(machine|deep|transfer)[- ]learning.*(reaction|synthe|yield|selectiv|cataly)|(reaction|synthe|yield|selectiv|cataly).*(machine|deep|transfer)[- ]learning/i, a: /high[- ]throughput experimentation|bayesian optimi[sz]ation|computer-aided synthesis/i, not: ENERGY },
];

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
/** Title from Crossref → safe HTML: only <sub>, <sup>, <i>, <b> survive, everything else is escaped. */
export function cleanTitle(raw) {
  let s = decode(decode(String(raw ?? "")));
  s = s.replace(/<mml:annotation[\s\S]*?<\/mml:annotation>/g, "");
  s = s.replace(/<(\/?)(?:jats:)?(sub|sup|i|b|em|strong|italic|bold)(?:\s[^>]*)?>/gi, (_, c, t) => `\u0001${c}${{ em: "i", italic: "i", strong: "b", bold: "b" }[t.toLowerCase()] || t.toLowerCase()}\u0002`);
  s = s.replace(/<\/?[a-z][^>]*>/gi, "").replace(/\s+/g, " ").trim();
  s = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  s = s.replace(/\u0001/g, "<").replace(/\u0002/g, ">");
  s = s.replace(/\s+<(sub|sup)>/g, "<$1>").replace(/<(sub|sup|i|b)>\s+/g, "<$1>").replace(/\s+<\/(sub|sup)>/g, "</$1>").replace(/(\S)\s+<\/(i|b)>/g, "$1</$2> ")
    .replace(/<\/sub> (?=[A-Z][a-z]?<sub>)/g, "</sub>").replace(/H<sub>2<\/sub> (?=[OS]\b)/g, "H<sub>2</sub>").replace(/<\/i>\s+(?=[-–‐−\]])/g, "</i>").replace(/(?<=[-–‐−(])\s+<i>/g, "<i>").replace(/<\/(sub|sup)>\s+(?=[-–‐−)\]/,.;:])/g, "</$1>").replace(/  +/g, " ").trim();
  for (const t of ["sub", "sup", "i", "b"]) if (s.split(`<${t}>`).length !== s.split(`</${t}>`).length) s = s.replace(new RegExp(`</?${t}>`, "g"), "");
  return s;
}
export const plain = (html) => decode(String(html).replace(/<[^>]+>/g, ""));
export function cleanAbstract(raw) {
  return cleanTitle(String(raw ?? "").replace(/<jats:title>[\s\S]*?<\/jats:title>/gi, " ").replace(/<\/jats:p>/gi, " ")).replace(/^(abstract|summary)[:.\s]+/i, "");
}

export function topicsOf(title, abstract = "") {
  title = title.replace(/₂/g, "2").replace(/₃/g, "3");
  return TOPICS.filter((x) => (x.t.test(title) || (abstract && x.a.test(abstract))) && !(x.not && x.not.test(title))).map((x) => x.id);
}

const SKIP = /^(frontispiece|issue|front|back|inside|outside|cover|editorial|masthead|contents|graphical abstract|table of contents|correction|corrigendum|erratum|retraction|expression of concern|publisher correction|author correction|addendum|reply to|preface|in this issue|announcement|news)\b|\b(front|back|inside|issue) (matter|cover)\b|cover (picture|feature|image|profile)|issue (information|editorial)|\(.*\d+\/20\d\d\)$/i;
/** Crossref record → { d: DOI, t: title (safe HTML), a: [authors], j: journal, c: date (ms), k: [topic ids] } or null. */
export function toPaper(it, { any = false } = {}) {
  const raw = it.title?.[0];
  if (!raw || !it.DOI) return null;
  const t = cleanTitle(raw), p = plain(t);
  if (SKIP.test(p) || p.length < 12) return null;
  const pre = it.DOI.startsWith("10.26434/");
  const j = pre ? PREPRINT : (it.ISSN || []).map((x) => BY_ISSN.get(x)).find(Boolean) || (any ? plain(cleanTitle(it["container-title"]?.[0] || "")) : "");
  if (!j && !any) return null;
  const a = (it.author || []).map((x) => x.name || [x.given, x.family].filter(Boolean).join(" ")).filter(Boolean).map((x) => x.replace(/\s+/g, " "));
  if (!a.length && !any) return null; // news items, notes
  const k = topicsOf(p, plain(cleanAbstract(it.abstract)));
  if (!any && !k.some((x) => x !== "supra") && (BROAD.has(j) || (pre && !/organic|catalysis/i.test(it["group-title"] || "")))) return null;
  const c = any && it.issued?.["date-parts"]?.[0]?.[0] ? Date.UTC(it.issued["date-parts"][0][0], (it.issued["date-parts"][0][1] || 1) - 1, it.issued["date-parts"][0][2] || 1) : Date.parse(it.created?.["date-time"]) || 0;
  const out = { d: it.DOI, t, a, j, c, k };
  const pii = it.DOI.startsWith("10.1016/") && it["alternative-id"]?.find((x) => /^S[0-9X]{16}$/.test(x));
  if (pii) out.i = `https://ars.els-cdn.com/content/image/1-s2.0-${pii}-ga1.jpg`;
  if (!pictureOf(out)) { const x = plain(cleanAbstract(it.abstract)); if (x) out.x = x.length > 260 ? x.slice(0, 260).replace(/\s+\S*$/, "") + " …" : x; } // no picture: a few lines of text instead
  return out;
}

// ---- graphical abstracts. The pictures stay on the publishers' servers; Paperflask only stores their addresses.
// Nature journals and Beilstein: the address follows from the DOI. Elsevier: from the article number (above). ACS, RSC, Wiley, Thieme: from their RSS feeds.
export const FEEDS = [
  ...["jacsat", "orlef7", "joceah", "accacs", "acscii", "jaaucr", "chreay", "achre4", "jmcmar", "orgnd7", "oprdfk"].map((x) => `https://pubs.acs.org/rss/${x}/asap.xml`),
  ...["sc", "cc", "gc", "qo", "ob", "cs"].map((x) => `http://feeds.rsc.org/rss/${x}`),
  ...["15213773", "15213765", "10990690", "16154169", "21960216"].map((x) => `https://onlinelibrary.wiley.com/feed/${x}/most-recent`),
  ...["00000083", "00000084"].map((x) => `https://www.thieme-connect.de/rss/thieme/en/10.1055-s-${x}.xml`),
];
/** Picture address for a paper, or "" when there is none. found = { doi: address } collected from the feeds. */
export function pictureOf(p, found = {}) {
  if (p.i || found[p.d.toLowerCase()]) return p.i || found[p.d.toLowerCase()];
  let m = /^10\.1038\/(s(\d+)-0(\d\d)-0*(\d+)-\w)$/.exec(p.d);
  if (m) return `https://media.springernature.com/lw685/springer-static/image/art%3A10.1038%2F${m[1]}/MediaObjects/${m[2]}_20${m[3]}_${m[4]}_Fig1_HTML.png`;
  m = /^10\.3762\/bjoc\.(\d+)\.(\d+)$/.exec(p.d);
  return m ? `https://www.beilstein-journals.org/bjoc/content/figures/1860-5397-${m[1]}-${m[2]}-graphical-abstract.png` : "";
}
export const isFigure1 = (url) => url.includes("springernature"); // these journals have no graphical abstract, so Figure 1 stands in
const PIC = /https:\/\/(?:(?:[\w-]+\.)?onlinelibrary\.wiley\.com\/cms\/asset\/[\w./-]+\.\w+|www\.thieme-connect\.(?:com|de)\/media\/[\w./-]+\.\w+|(?:acs|rscj)\.silverchair-cdn\.com\/[^\s"'<>]+)/i;
/** Feed entries (as text) → { doi: address }. */
export function picturesIn(entries) {
  const out = {};
  for (const raw of entries) {
    const e = decode(decode(raw));
    const d = /10\.(?:1002|1055|1021|1039)\/[\w.()-]+/.exec(e)?.[0], u = PIC.exec(e)?.[0];
    if (d && u) out[d.toLowerCase()] = u;
  }
  return out;
}
/** Newest ten entries of each feed through rss2json.com, for when the collected file is old: a web page may not read the feeds itself. */
export async function fetchPictures(feeds = FEEDS) {
  const all = [];
  for (let i = 0; i < feeds.length; i += 6) all.push(...await Promise.all(feeds.slice(i, i + 6).map(async (f) => {
    try { const r = await (await fetch("https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(f))).json(); return picturesIn((r.items || []).map((x) => [x.guid, x.link, x.thumbnail, x.content, x.description].join(" "))); }
    catch { return {}; }
  })));
  return Object.assign({}, ...all);
}

const API = "https://api.crossref.org/works";
const SELECT = "DOI,title,author,created,abstract,ISSN,type,container-title,group-title,alternative-id";
const day = (ms) => new Date(ms).toISOString().slice(0, 10);
// Crossref allows one request at a time and one per second, so all requests wait in one line; what the reader asked for goes first.
const line = [];
let running = false;
async function run() {
  if (running) return;
  running = true;
  while (line.length) {
    const job = line.shift(), t = Date.now();
    try { job.ok(await load(job.url)); } catch (e) { job.no(e); }
    await new Promise((ok) => setTimeout(ok, Math.max(0, 1100 - (Date.now() - t))));
  }
  running = false;
}
const getJson = (url, first) => new Promise((ok, no) => { line[first ? "unshift" : "push"]({ url, ok, no }); run(); });
async function load(url, tries = 4) {
  for (let i = 0; ; i++) {
    let r;
    try { r = await fetch(url); } catch (e) { if (i >= tries - 1 || globalThis.navigator?.onLine === false) throw e; }
    if (r?.ok) return (await r.json()).message;
    if (r && r.status !== 429 && r.status < 500 || i >= tries - 1) throw new Error("Crossref answered " + (r ? r.status : "nothing")); // 429 = too many at once
    await new Promise((ok) => setTimeout(ok, 1500 * (i + 1)));
  }
}
/** Newest papers since a date, page by page; onPage gets each batch so the screen can fill while the rest loads. */
export async function fetchNew(sinceMs, onPage, { rows = 200, maxPages = 20 } = {}) {
  const src = [JOURNALS.map((j) => "issn:" + j[0]).join(",") + ",type:journal-article", "prefix:10.26434,type:posted-content"];
  for (const f of src) {
    for (let p = 0, total = 1; p * rows < total && p < maxPages; p++) {
      const m = await getJson(`${API}?filter=${f},from-created-date:${day(sinceMs)}&sort=created&order=desc&rows=${rows}&offset=${p * rows}&select=${SELECT}`);
      total = m["total-results"];
      onPage(m.items.map((x) => toPaper(x)).filter(Boolean), p, total);
    }
  }
}
/** Search everything Crossref knows (all journals, all years). */
export async function searchAll(q) {
  const m = await getJson(`${API}?query.bibliographic=${encodeURIComponent(q)}&filter=type:journal-article&rows=40&select=${SELECT},issued`, true);
  return m.items.map((x) => toPaper(x, { any: true })).filter(Boolean);
}
export async function fetchAbstract(doi) {
  const m = await getJson(`${API}/${encodeURIComponent(doi)}`, true);
  return cleanAbstract(m.abstract);
}
/** Join lists, newest first, one entry per DOI (and one per preprint, whatever the version). */
export function merge(...lists) {
  const seen = new Map();
  for (const p of lists.flat()) { const id = p.j === PREPRINT ? "pre:" + plain(p.t).toLowerCase() : p.d.toLowerCase(); if (!seen.has(id)) seen.set(id, p); }
  return [...seen.values()].sort((x, y) => y.c - x.c);
}
