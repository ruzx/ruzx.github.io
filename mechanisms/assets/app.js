/* Shared by every page: theme, review badge, service worker (offline), toast, small helpers. */
(function () {
  const root = document.documentElement.dataset.root || './';
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // theme: system by default, button cycles light / dark / system
  const TK = 'aba-theme';
  const applyTheme = t => { if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };
  applyTheme(localStorage.getItem(TK));
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-theme-toggle]'); if (!b) return;
    const cur = localStorage.getItem(TK), nxt = cur === 'light' ? 'dark' : cur === 'dark' ? '' : 'light';
    if (nxt) localStorage.setItem(TK, nxt); else localStorage.removeItem(TK);
    applyTheme(nxt); toast(nxt ? `Theme: ${nxt}` : 'Theme: follows your system');
  });

  // toast
  let tEl, tTimer;
  function toast(msg, action, fn, ms = 3200) {
    if (!tEl) { tEl = el('div', 'toast'); tEl.setAttribute('role', 'status'); document.body.append(tEl); }
    tEl.replaceChildren(el('span', null, msg));
    if (action) { const b = el('button', null, action); b.onclick = () => { hide(); fn(); }; tEl.append(b); }
    requestAnimationFrame(() => tEl.classList.add('show'));
    clearTimeout(tTimer); if (ms) tTimer = setTimeout(hide, ms);
    function hide() { tEl.classList.remove('show'); }
  }

  // cards + library (one small json for the whole site)
  let dataP;
  const data = () => dataP || (dataP = window.ABA_DATA ? Promise.resolve(window.ABA_DATA)       // assets/data.js (works from file:// too)
  : fetch(root + 'assets/data.js').then(r => r.text()).then(t => JSON.parse(t.slice(t.indexOf('=') + 1).trim().replace(/;$/, ''))));

  // offline: service worker at the site root (works in any sub-folder)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    addEventListener('load', () => {
      navigator.serviceWorker.register(root + 'sw.js', {scope: root}).then(reg => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          nw && nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller)
              toast('A new version of the site is ready.', 'Reload', () => location.reload(), 0);
          });
        });
      }).catch(() => {});
    });
  }
  addEventListener('offline', () => toast('You are offline. Saved pages and videos still work.'));

  // periodic-table style tile for a reaction, and recall level as electron pairs (0-4 dots, two pairs)
  const tile = (r, cls = '') => { const t = el('span', `el g${r.group % 6} ${cls}`); t.append(el('small', null, String(r.num)), r.symbol); t.setAttribute('aria-hidden', 'true'); return t; };
  // Progress only ever goes up on screen (best level reached), so a missed answer never takes dots away.
  // The scheduling itself stays hidden: no level names, no due counts.
  const LV = ['', '', '', '', ''];
  const best = (key, lv) => {
    try { const m = JSON.parse(localStorage.getItem('aba-best') || '{}'); if (lv > (m[key] || 0)) { m[key] = lv; localStorage.setItem('aba-best', JSON.stringify(m)); } return Math.max(lv, m[key] || 0); }
    catch { return lv; }
  };
  const dots = (lv, group, key) => {
    if (key) lv = best(key, lv);
    const w = el('span', `ep g${(group || 0) % 6}`); w.title = 'Progress'; w.setAttribute('aria-label', `progress ${lv} of 4`);
    for (let p = 0; p < 2; p++) { const s = el('span'); for (let k = 0; k < 2; k++) s.append(el('i', 2 * p + k < lv ? 'on' : null)); w.append(s); }
    return w;
  };
  window.App = {root, el, shuffle, toast, data, tile, dots, LV};
})();
