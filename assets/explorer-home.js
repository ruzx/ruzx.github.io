// Added by sync-explorer.mjs: a small "back to the main site" link inside the Explorer's top bar,
// and on the synthesis page a link from a method card to the matching mechanism animation (/mechanisms/).
(function () {
  function add() {
    var bar = document.querySelector(".topbar .in");
    if (!bar || bar.querySelector(".site-home")) return;
    var a = document.createElement("a");
    a.className = "site-home"; a.href = "/teaching/"; a.title = "All teaching tools";
    a.textContent = "← ruzx.github.io";
    a.style.cssText = "font-size:12.5px;color:var(--ink3);text-decoration:none;white-space:nowrap;margin-left:10px";
    var themes = bar.querySelector(".themes");
    bar.insertBefore(a, themes || null);
  }
  // synthesis-card id → [mechanism page, title]
  var MECH = {
    sn2: [["sn2", "SN2"], ["williamson", "Williamson ether synthesis"], ["mitsunobu", "Mitsunobu reaction"]],
    aldol: [["aldol", "Aldol reaction"]],
    suzuki: [["suzuki", "Suzuki coupling"]]
  };
  function mech() {
    var box = document.getElementById("mbox");
    if (!box || typeof SYN === "undefined") return;
    new MutationObserver(function () {
      var h = box.querySelector("h2");
      if (!h || box.querySelector(".mech-link")) return;
      var r = SYN.filter(function (x) { return x.title === h.textContent; })[0];
      var list = r && MECH[r.id];
      if (!list) return;
      var p = document.createElement("p");
      p.className = "mech-link"; p.style.cssText = "margin:14px 0 0;font-size:14px";
      p.append("▶ Watch the mechanism: ");
      list.forEach(function (m, i) {
        var a = document.createElement("a"); a.href = "/mechanisms/" + m[0] + "/"; a.textContent = m[1];
        if (i) p.append(" · ");
        p.append(a);
      });
      var lab = { sn2: ["sn2", "SN2"] }[r.id];      // mechanisms that Arrow Lab already has
      if (lab) { var q = document.createElement("a"); q.href = "/arrowlab/play.html?m=" + lab[0]; q.textContent = "draw the " + lab[1] + " arrows yourself"; p.append(" · ✎ ", q); }
      box.append(p);
    }).observe(box, { childList: true });
  }
  function init() { add(); mech(); }
  if (!document.querySelector('script[src*="family.js"]')) {     // Watch → Practise → Play bar shared by all teaching sites
    var f = document.createElement("script"); f.src = "/assets/family.js"; f.defer = true; document.head.appendChild(f);
  }
  if (!document.querySelector('script[src*="report.js"]')) {     // "Found a mistake?" button
    var r = document.createElement("script"); r.src = "/assets/report.js"; r.defer = true;
    r.dataset.to = "ruzal@kth.se"; r.dataset.repo = "ruzx/ruzx.github.io"; document.head.appendChild(r);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
