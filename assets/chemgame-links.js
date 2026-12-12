// Added by update-apps.mjs after ChemGame is copied here: a small "more on this site" line under the game cards.
(function () {
  function add() {
    if (document.querySelector(".site-more")) return;
    var hit = Array.prototype.find.call(document.querySelectorAll("body *"), function (n) {
      return n.children.length === 0 && n.textContent.trim() === "Group Bingo";
    });
    if (!hit) return;
    var grid = hit.parentElement;
    while (grid && grid.parentElement && grid.parentElement.textContent.indexOf("Transform Link") < 0) grid = grid.parentElement;
    grid = grid && grid.parentElement;
    if (!grid || !grid.parentElement) return;
    var p = document.createElement("p");
    p.className = "site-more";
    p.style.cssText = "text-align:center;margin:22px auto 0;font-size:14px;opacity:.85";
    p.innerHTML = 'More: <a href="/mechanisms/">watch mechanisms</a> · <a href="/arrowlab/">draw the arrows yourself</a> · <a href="/explorer/">spectroscopy and synthesis lessons</a>';
    grid.parentElement.insertBefore(p, grid.nextSibling);
  }
  function init() { add(); new MutationObserver(add).observe(document.body, { childList: true, subtree: true }); }
  if (!document.querySelector('script[src*="family.js"]')) {     // Watch → Practise → Play bar shared by all teaching sites
    var f = document.createElement("script"); f.src = "/assets/family.js"; f.defer = true; document.head.appendChild(f);
  }
  if (!document.querySelector('script[src*="report.js"]')) {     // "Found a mistake?" button
    var r = document.createElement("script"); r.src = "/assets/report.js"; r.defer = true;
    r.dataset.to = "ruzal@kth.se"; r.dataset.repo = "ruzx/ruzx.github.io"; document.head.appendChild(r);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
