// ChemEdit Total Commander Lister plugin: the web app's window.__TAURI__ bridge, backed by the plugin DLL.
// Injected before the page's own scripts run. The app (pwa/) is unchanged: it sees the same commands as the
// Tauri desktop shell (read_file, write_file, fs_*, startup_paths, quit, read_chemdraw_clipboard, …).
//
// Wire format, page -> DLL: one string, fields separated by U+001F:
//   id, command, then key/value pairs. Headers are keys prefixed "h:", a raw byte body is key "__body" (base64).
//   id 0 = notification, no reply.
// DLL -> page: JSON { id, ok, v?, error?, b64?, field? } (b64 = binary result, or v[field] when field is set)
//   or { event, payload } for events (open-paths, close-requested).
(() => {
  if (window.__TAURI__ || !window.chrome || !window.chrome.webview) return;
  const wv = window.chrome.webview;
  const SEP = "\u001f";
  let seq = 0;
  const pending = new Map();
  const listeners = new Map();

  const b64enc = (u8) => {
    let s = "";
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const b64dec = (s) => {
    const bin = atob(s);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  };
  const notify = (what) => wv.postMessage(["0", what].join(SEP));

  wv.addEventListener("message", (e) => {
    const m = e.data;
    if (!m || typeof m !== "object") return;
    if (m.event) {
      for (const cb of listeners.get(m.event) || []) {
        try { cb({ event: m.event, id: 0, payload: m.payload }); } catch (err) { console.error(err); }
      }
      return;
    }
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    if (!m.ok) { p.reject(m.error); return; }
    let v = m.v === undefined ? null : m.v;
    if (m.b64 !== undefined) {
      if (m.field && v && typeof v === "object") v[m.field] = b64dec(m.b64);
      else v = b64dec(m.b64);
    }
    p.resolve(v);
  });

  function invoke(cmd, args, opts) {
    return new Promise((resolve, reject) => {
      const id = ++seq;
      const parts = [String(id), String(cmd)];
      if (args instanceof Uint8Array || args instanceof ArrayBuffer) {
        parts.push("__body", b64enc(args instanceof Uint8Array ? args : new Uint8Array(args)));
      } else if (args && typeof args === "object") {
        for (const [k, v] of Object.entries(args)) {
          if (v === null || v === undefined) continue;
          parts.push(k, Array.isArray(v) ? v.join("\u001e") : String(v));
        }
      }
      const hd = opts && opts.headers;
      if (hd) for (const [k, v] of Object.entries(hd)) parts.push("h:" + k, String(v));
      pending.set(id, { resolve, reject });
      try { wv.postMessage(parts.join(SEP)); } catch (err) { pending.delete(id); reject(String(err)); }
    });
  }

  function listen(ev, cb) {
    if (!listeners.has(ev)) listeners.set(ev, new Set());
    listeners.get(ev).add(cb);
    return Promise.resolve(() => listeners.get(ev).delete(cb));
  }

  window.__TAURI__ = { core: { invoke }, event: { listen } };
  window.__CHEMEDIT_TC_LISTER__ = true;

  // The plugin has its own browser profile. Don't greet Lister users with "choose a folder" on first use:
  // start with browser storage; a library folder can still be chosen in Settings.
  try { if (!localStorage.getItem("ce.storage")) localStorage.setItem("ce.storage", "browser"); } catch { /* */ }

  // Lister is a file viewer: when the editor is closed (Esc / "← Back", after the app's own unsaved-changes
  // question), close Lister too. Opening the next file (closeEditor + openEditor) is not a close: wait a moment.
  let had = false, timer = 0;
  const check = () => {
    if (document.querySelector(".ed-overlay")) { had = true; if (timer) { clearTimeout(timer); timer = 0; } return; }
    if (had && !timer) timer = setTimeout(() => {
      timer = 0;
      if (!document.querySelector(".ed-overlay")) { had = false; notify("__editor_closed"); }
    }, 300);
  };
  const start = () => new MutationObserver(check).observe(document.body, { childList: true });
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);

  // Esc outside the editor (e.g. the file had no structure, only the library is showing): close Lister.
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (document.querySelector(".ed-overlay, .app-dlg-back, .welcome")) return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    notify("__escape");
  });
})();
