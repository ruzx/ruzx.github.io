# ChemEdit Lister plugin for Total Commander

View **and edit** chemical structures right in Total Commander: Lister (F3) and Quick View (Ctrl+Q).
This is the same ChemEdit app as the desktop and web versions, shown inside Lister.

Supported files: `.cdxml`, `.cdx`, `.mol`, `.mdl`, `.sdf`/`.sd`, `.rxn`, `.ket`, `.smi`/`.smiles`, `.chemedit`,
and `.svg` files that contain a ChemEdit drawing.

## Install

1. Download `wlx_chemedit.zip` (GitHub *Actions → Total Commander plugin*, or a release).
2. In Total Commander, open the zip (Enter on it). TC asks whether to install the plugin. Say **Yes**.
   This works for both 32-bit (`chemedit.wlx`) and 64-bit (`chemedit.wlx64`) Total Commander.

You need the **Microsoft Edge WebView2 Runtime**. It is already on Windows 10/11. If it's missing, the plugin
tells you where to get it.

## Use

- **F3** or **Ctrl+Q** on a structure file opens it in the ChemEdit editor.
- **Ctrl+S** saves back to the same file. A binary `.cdx` is saved as `.cdxml` next to it, as in the desktop app.
- **Esc** closes the editor and Lister. If there are unsaved changes, ChemEdit asks first. **Alt+F4** asks too.
  Closing Lister with its close button does **not** ask, so save first.
- Moving to the next or previous file in Lister (or the cursor in Quick View) opens that file.
- **Ctrl+V** pastes ChemDraw's native clipboard data, as in the desktop app.
- To edit with the full app, set ChemEdit desktop as the F4 editor: *Configuration → Options → Edit/View → Editor*.

## Settings (`chemedit.ini`, next to the plugin)

| Key | Meaning |
|---|---|
| `LibraryFolder` | The folder for the library and lab notebook (like the desktop app's `--folder=`) |
| `DataFolder` | Where WebView2 keeps the plugin's profile (default `%LOCALAPPDATA%\ChemEdit\TotalCommander`) |
| `DevTools` | `1` turns on developer tools |

## How it works

| File | What it is |
|---|---|
| `src/chemedit_wlx.cpp` | The Lister plugin DLL. Hosts WebView2 in the Lister window and serves `app/` (the built `pwa/app`) from the plugin folder at `https://app.chemedit.example/`. Also does the native work: file read/write, library folder, folder picker, ChemDraw clipboard |
| `src/bridge.js` | Injected into the page as `window.__TAURI__`, with the same commands as the Tauri desktop shell (`desktop/src-tauri/src/main.rs`). The web app runs **unchanged**: it believes it is the desktop app |
| `src/listplug.h`, `chemedit.def` | Total Commander's Lister plugin interface |
| `CMakeLists.txt` | Builds `chemedit.wlx64` / `chemedit.wlx` with MSVC and the WebView2 SDK (static loader, static CRT: one DLL, no other dependencies) |
| `pluginst.inf` | Lets Total Commander install the plugin from the zip |

## Build

On Windows with Visual Studio 2022 (C++ workload), CMake and Node.js 20+:

```powershell
npm ci; node pwa/build.mjs                       # → pwa/app
Invoke-WebRequest https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2 -OutFile wv2.zip
Expand-Archive wv2.zip wv2
cmake -S tclister -B build64 -A x64   -DWEBVIEW2_DIR="$PWD/wv2"; cmake --build build64 --config Release
cmake -S tclister -B build32 -A Win32 -DWEBVIEW2_DIR="$PWD/wv2"; cmake --build build32 --config Release
```

Then put `chemedit.wlx64`, `chemedit.wlx`, `pluginst.inf`, `chemedit.ini` and `pwa/app` (as `app`) in one folder.
`.github/workflows/tclister.yml` does all of this and packs the zip.
