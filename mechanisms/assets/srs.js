/* Spaced repetition for Arrow by Arrow.
   Scheduler: FSRS-4.5 (free spaced repetition scheduler, open-spaced-repetition.github.io) with its default
   parameters and 90 % target recall. Grades: 1 Again (wrong), 2 Hard, 3 Good, 4 Easy.
   A wrong answer comes back after 10 minutes (and again later in the same session); right answers
   are spaced out further each time. Everything is stored in this browser (localStorage), nothing is sent anywhere. */
(function () {
  const KEY = 'aba-srs-v1', DAY = 864e5, MIN = 6e4;
  const w = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
  const DECAY = -0.5, FACTOR = 19 / 81, RETAIN = 0.9, MAXIVL = 365;
  const clampD = d => Math.min(10, Math.max(1, d));
  const R = (t, s) => Math.pow(1 + FACTOR * t / s, DECAY);
  const ivl = s => Math.min(MAXIVL, Math.max(1, Math.round(s / FACTOR * (Math.pow(RETAIN, 1 / DECAY) - 1))));
  const d0 = g => clampD(w[4] - Math.exp(w[5] * (g - 1)) + 1);

  let st;
  const load = () => {
    if (st) return st;
    try { st = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { st = null; }
    if (!st || typeof st !== 'object') st = {};
    st.cards = st.cards || {}; st.log = st.log || []; st.days = st.days || {};
    return st;
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} dispatchEvent(new Event('srs-change')); };
  const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  // the next state of a card for grade g (does not save)
  function next(c, g, now) {
    c = c ? {...c} : null;
    if (!c || !c.reps) {                                   // first time seen
      c = {s: w[g - 1], d: d0(g), reps: 0, lapses: g === 1 ? 1 : 0};
    } else {
      const t = Math.max(0, (now - c.last) / DAY), r = R(t, c.s);
      if (g === 1) {
        c.s = Math.min(c.s, w[11] * Math.pow(c.d, -w[12]) * (Math.pow(c.s + 1, w[13]) - 1) * Math.exp(w[14] * (1 - r)));
        c.lapses++;
      } else {
        const hard = g === 2 ? w[15] : 1, easy = g === 4 ? w[16] : 1;
        c.s = c.s * (1 + Math.exp(w[8]) * (11 - c.d) * Math.pow(c.s, -w[9]) * (Math.exp(w[10] * (1 - r)) - 1) * hard * easy);
      }
      const dn = c.d - w[6] * (g - 3);
      c.d = clampD(w[7] * d0(4) + (1 - w[7]) * dn);
    }
    c.reps++; c.last = now;
    c.due = g === 1 ? now + 10 * MIN : now + ivl(c.s) * DAY;
    c.state = g === 1 ? 'learn' : 'review';
    return c;
  }

  const fmt = ms => {
    if (ms < 60 * MIN) return Math.max(1, Math.round(ms / MIN)) + ' min';
    if (ms < DAY) return Math.round(ms / 36e5) + ' h';
    const d = Math.round(ms / DAY);
    return d < 30 ? d + (d === 1 ? ' day' : ' days') : d < 365 ? Math.round(d / 30) + ' mo' : Math.round(d / 365) + ' y';
  };

  const SRS = {
    load, fmt, DAY,
    card: id => load().cards[id],
    grade(id, g, now = Date.now()) {
      load();
      const c = next(st.cards[id], g, now);
      st.cards[id] = c;
      st.log.push([now, id, g]); if (st.log.length > 5000) st.log.splice(0, st.log.length - 5000);
      const k = dayKey(now); st.days[k] = (st.days[k] || 0) + 1;
      save(); return c;
    },
    preview(id, now = Date.now()) {                     // {1:'10 min',2:'1 day',3:'4 days',4:'2 wk'}
      const o = {}; [1, 2, 3, 4].forEach(g => { o[g] = fmt(next(load().cards[id], g, now).due - now); }); return o;
    },
    R(c, now = Date.now()) { return c && c.reps ? R(Math.max(0, (now - c.last) / DAY), c.s) : 0; },
    // recall estimate for progress bars: a card whose last answer was wrong counts as not known yet
    strength(c, now = Date.now()) { return !c ? 0 : c.state === 'learn' ? 0 : SRS.R(c, now); },
    due(ids, now = Date.now()) { const C = load().cards; return ids.filter(id => C[id] && C[id].due <= now); },
    seen(ids) { const C = load().cards; return ids.filter(id => C[id]); },
    stats(allIds, now = Date.now()) {
      const C = load().cards, ids = allIds || Object.keys(C);
      const seen = ids.filter(id => C[id]);
      const due = seen.filter(id => C[id].due <= now).length;
      const mature = seen.filter(id => C[id].s >= 21).length;
      const recent = st.log.filter(l => l[0] > now - 30 * DAY);
      const ret = recent.length ? recent.filter(l => l[2] > 1).length / recent.length : null;
      let streak = 0;
      for (let t = now; ; t -= DAY) { if (st.days[dayKey(t)]) streak++; else if (t === now) continue; else break; if (streak > 3650) break; }
      const today = st.days[dayKey(now)] || 0;
      return {total: ids.length, seen: seen.length, due, mature, retention: ret, streak, today, reviews: st.log.length};
    },
    forecast(ids, days = 7, now = Date.now()) {
      const C = load().cards, out = Array(days).fill(0);
      const start = new Date(now); start.setHours(0, 0, 0, 0);
      ids.forEach(id => { const c = C[id]; if (!c) return; const k = Math.floor((Math.max(c.due, now) - start) / DAY); if (k >= 0 && k < days) out[k]++; });
      return out;
    },
    days() { return load().days; },
    // recall level of one card, 0-4 (shown as electron-pair dots): 0 new, 1 just missed, 2 < 1 week, 3 < 3 weeks, 4 long-term
    level(c) { return !c ? 0 : c.state === 'learn' ? 1 : c.s < 7 ? 2 : c.s < 21 ? 3 : 4; },
    groupLevel(ids) { if (!ids.length) return 0; const C = load().cards; return Math.round(ids.reduce((t, id) => t + SRS.level(C[id]), 0) / ids.length); },
    todayCount(now = Date.now()) { return load().days[dayKey(now)] || 0; },
    dayKey,
    export() { return JSON.stringify(load()); },
    import(txt) { const o = JSON.parse(txt); if (!o || !o.cards) throw new Error('not a progress file'); st = o; load(); save(); },
    reset() { st = {cards: {}, log: [], days: {}}; save(); }
  };
  window.SRS = SRS;
})();
