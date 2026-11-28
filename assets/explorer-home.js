// Added by sync-explorer.mjs: a small "back to the main site" link inside the Explorer's top bar.
(function () {
  function add() {
    var bar = document.querySelector(".topbar .in");
    if (!bar || bar.querySelector(".site-home")) return;
    var a = document.createElement("a");
    a.className = "site-home"; a.href = "/teaching/"; a.title = "Ruzal Sitdikov — all teaching tools";
    a.textContent = "← ruzx.github.io";
    a.style.cssText = "font-size:12.5px;color:var(--ink3);text-decoration:none;white-space:nowrap;margin-left:10px";
    var themes = bar.querySelector(".themes");
    bar.insertBefore(a, themes || null);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add();
})();
