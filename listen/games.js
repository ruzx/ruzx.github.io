// The three games. Each entry asks the game's own code for a "listen to everything" track, so new recordings, words and lessons of a
// game are used here without any change. A game that cannot be loaded is left out; the others still play.
// make(minutes, pause) → {segs: [{t, end, first, slow, quiet, item, phase}], blob, view(seg) → {phase, q, a, hide}, note(items heard, seconds)}
const at = (game, path) => new URL(`../${game}/${path}`, import.meta.url).href;
const json = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); };

/** svenska and espanol are built the same way */
async function language(game, minutes, pause) {
  const [data, audio, clips, P, model, storage, words] = await Promise.all(['core/data', 'core/audio', 'listen/clips', 'listen/programs', 'core/model', 'core/storage', 'listen/strings'].map((f) => import(at(game, `js/${f}.js`))));
  const [D, , builders] = await Promise.all([data.loadData(), clips.loadEnglish(), json(at(game, 'data/builders.json'))]);
  D.builders = builders; audio.setManifest(D.has);
  if (game === 'svenska') try { D.book = await (await import(at(game, 'js/book/shared.js'))).bookSentences(); } catch { /* without the audiobook */ }
  const T = await P.build(D, 'mix', { minutes, pause }); const { items } = T; const saved = new Set();
  const single = (x) => !x.link && ['sentences', 'mistakes', 'shadow'].includes(x.kind);          // these return after some days
  return {
    ...T,
    view(g) {
      const it = items[g.item]; if (!it) return { phase: '', q: '', a: '' };
      const ru = storage.getSettings().ui === 'ru'; const own = (s) => (ru && s.ru) || s.en || '';
      return { phase: g.phase === 'tip' ? it.tip : words.T(g.phase === 'link' ? it.link : g.phase), q: g.phase === 'which' ? '' : own(it.s),
        a: [it.s.sv, it.more?.sv].filter(Boolean).join(' · '), hide: ['en', 'sayIt', 'which', 'tip'].includes(g.phase) };
    },
    note(heard, seconds) {
      const st = P.loadState();
      for (const i of heard) {
        if (saved.has(i) || !items[i] || items[i].link) continue; saved.add(i); const it = items[i];
        if (single(it)) P.heard(st, it.s.id, null); else if (it.id) st.last[it.id] = Date.now();
        if (it.text && items.findLastIndex((x) => x.text?.id === it.text.id) === i) st.texts[it.text.id] = (st.texts[it.text.id] || 0) + 1;      // the story was heard to its end
      }
      P.saveState(st); if (seconds >= 1) model.addTime(seconds);
    },
  };
}

async function chemistry(minutes, pause) {
  const game = 'arrowlab'; const [P, M, S] = await Promise.all(['listen/programs', 'listen/mp3', 'strings'].map((f) => import(at(game, `js/${f}.js`))));
  const D = P.addSignal(await json(at(game, 'data/listen.json'))); const st0 = P.loadState();
  // the next part of a course comes first, if there are courses and it leaves enough time; then everything else
  let plan = { steps: [], items: [] }; let left = minutes;
  const add = (x) => { const n = plan.items.length; x.steps.forEach((s) => plan.steps.push({ ...s, item: s.item + n })); plan.items.push(...x.items); };
  const courseParts = (D.courses || []).flatMap((c) => c.parts);
  if (courseParts.length) try {
    const c = P.coursePlan(D, st0, '', pause); const min = c.steps.reduce((n, s) => n + (s.gap ?? P.secs(D, s.c)), 0) / 60;
    if (min < minutes * 0.6) { add(c); add({ items: [], steps: [{ gap: 1.5, item: -1, phase: 'tell' }] }); left -= min; }
  } catch (e) { console.warn('course', e); }
  add(P.everythingPlan(D, st0, left, pause)); plan.steps = P.withSignal(D, plan).steps; const packs = new Map(); const saved = new Set();
  const get = async (i) => {
    if (packs.has(i)) return;
    const r = await fetch(at(game, 'audio/listen/' + D.packs[i])); if (!r.ok) throw new Error(`${r.status} ${D.packs[i]}`);
    const b = new Uint8Array(await r.arrayBuffer()); packs.set(i, b.subarray(M.tagSize(b)));
  };
  try { await Promise.all([...new Set(plan.steps.filter((s) => s.c).map((s) => D.clips[s.c][0]))].map(get)); } catch (e) {      // no internet: questions from the recordings that are saved
    await Promise.allSettled(D.packs.map((_, i) => get(i))); const have = (c) => packs.has(D.clips[c][0]);
    const some = D.recall.filter((x) => have(x.cq) && have(x.ca)); if (!some.length) throw e;
    plan = P.recallPlan({ ...D, recall: some }, st0, minutes, pause); if (have('sig-ask')) plan = P.withSignal(D, plan);
  }
  const { items } = plan;
  const parts = []; const segs = []; let t = 0;
  for (const s of plan.steps) {
    let b; if (s.c) { const [p, from, n] = D.clips[s.c]; b = packs.get(p).subarray(from * M.FRAME, (from + n) * M.FRAME); } else b = M.silence(s.gap);
    parts.push(b); segs.push({ ...s, quiet: !s.c, t, end: t += (b.length / M.FRAME) * M.SEC });
  }
  /** a story, talk or life is counted, so that the next session brings another one */
  const idOf = (it) => it.story && ([...D.stories, ...D.talks, ...D.people, ...courseParts].find((x) => x.lines === it.story.lines) || (it.show && { id: it.show.mech }));
  const last = new Map(); items.forEach((it, i) => { const x = idOf(it); if (x) last.set(i, x.id || x.mech); });
  const ends = new Map([...last].map(([i, id]) => [id, i]));
  return {
    segs, blob: M.toBlob(parts),
    view(g) {
      const it = items[g.item]; const [q, a] = it.r ? [it.r.q, it.r.a] : it.lines.map((k) => it.story.lines[k][1]);
      return { phase: S.t('listen.ph.' + g.phase), q, a: a || '', hide: g.phase !== 'answer' };
    },
    note(heard) {
      const st = P.loadState();
      for (const i of heard) {
        if (saved.has(i)) continue; saved.add(i); const it = items[i];
        if (it.r && !saved.has(it.r.cq)) { saved.add(it.r.cq); P.heard(st, it.r.cq); }
        const id = last.get(i); if (id && ends.get(id) === i) st.story[id] = (st.story[id] || 0) + 1;
      }
      P.saveState(st);
    },
  };
}

export const GAMES = {
  svenska: { name: '🇸🇪 Swedish', minutes: 15, make: (m, p) => language('svenska', m, p) },
  arrowlab: { name: '⚗️ Chemistry', minutes: 10, make: chemistry },
  espanol: { name: '🇪🇸 Spanish', minutes: 10, make: (m, p) => language('espanol', m, p) },
};
