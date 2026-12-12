/* The teaching sites on ruzx.github.io as one path: Watch → Practise → Play, plus Explore and the main site.
   One small file that every sub-site loads, so the links are the same everywhere. No dependencies, ~2 kB. */
(function () {
  if (document.querySelector(".rz-path")) return;
  var S = [
    ["/mechanisms/", "Watch", "Arrow by Arrow", "Animated mechanisms"],
    ["/arrowlab/", "Practise", "Arrow Lab", "Draw the arrows yourself"],
    ["/chemgame/", "Play", "ChemGame", "Organic chemistry games"],
    ["/explorer/", "Explore", "Instruments", "Spectroscopy and synthesis"]
  ];
  var here = location.pathname;
  var css = ".rz-path{font:13px/1.3 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:inherit;" +
    "border-bottom:1px solid rgba(128,128,128,.28);overflow-x:auto;scrollbar-width:none;position:relative;z-index:20}" +
    ".rz-path::-webkit-scrollbar{display:none}" +
    ".rz-path ol{display:flex;align-items:center;gap:2px;list-style:none;margin:0 auto;padding:5px 10px;max-width:1100px;white-space:nowrap}" +
    ".rz-path li{display:flex;align-items:center}" +
    ".rz-path a{display:inline-flex;align-items:baseline;gap:6px;color:inherit;text-decoration:none;padding:4px 10px;border-radius:999px;border:1.5px solid transparent}" +
    ".rz-path a:hover{background:rgba(128,128,128,.14)}" +
    ".rz-path a:focus-visible{outline:2px solid currentColor;outline-offset:1px}" +
    ".rz-path a[aria-current]{border-color:currentColor;font-weight:700}" +
    ".rz-path .n{opacity:.68}.rz-path .ar{opacity:.45;padding:0 1px}.rz-path .home{margin-left:auto}" +
    "@media (max-width:640px){.rz-path .n{display:none}}" +
    "@media print{.rz-path{display:none}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var nav = document.createElement("nav"); nav.className = "rz-path"; nav.setAttribute("aria-label", "Learn organic chemistry");
  var ol = document.createElement("ol");
  S.forEach(function (s, i) {
    var li = document.createElement("li");
    if (i > 0 && i < 3) { var ar = document.createElement("span"); ar.className = "ar"; ar.setAttribute("aria-hidden", "true"); ar.textContent = "→"; li.appendChild(ar); }
    if (i === 3) { var sep = document.createElement("span"); sep.className = "ar"; sep.setAttribute("aria-hidden", "true"); sep.textContent = "·"; li.appendChild(sep); }
    var a = document.createElement("a"); a.href = s[0]; a.title = s[3];
    if (here.indexOf(s[0]) === 0) a.setAttribute("aria-current", "page");
    var b = document.createElement("b"); b.textContent = s[1];
    var n = document.createElement("span"); n.className = "n"; n.textContent = s[2];
    a.appendChild(b); a.appendChild(n); li.appendChild(a); ol.appendChild(li);
  });
  var hl = document.createElement("li"); hl.className = "home";
  var h = document.createElement("a"); h.href = "/teaching/"; h.title = "All teaching tools on ruzx.github.io"; h.textContent = "All tools";
  hl.appendChild(h); ol.appendChild(hl);
  nav.appendChild(ol);
  function put() { document.body.insertBefore(nav, document.body.firstChild); }
  if (document.body) put(); else document.addEventListener("DOMContentLoaded", put);
})();
