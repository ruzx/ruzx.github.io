# Listen to everything

One track from three games for hands-free listening: [svenska](../svenska/), [Arrow Lab](../arrowlab/), [español](../espanol/). Address: `https://ruzx.github.io/listen/`.

- **Nothing to update.** The page asks each game's own code for its "everything" track (`games.js`), so new recordings, words and courses of a game are used as soon as that game is published. A game that cannot be loaded is left out.
- `./?go=1` starts at once; this is what the icon on the phone does. `./` shows the order and the minutes (also: press and hold the icon).
- Each game remembers what was heard, in its own saved progress. Settings of the games are not changed.
- Offline it plays what is already saved on the phone. No version number to raise: with internet the newest files are always taken first.
- **It depends on these names** in the games: svenska and espanol `js/listen/programs.js` (`build`, `heard`, `loadState`, `saveState`), `clips.js`, `strings.js`, `core/data.js`, `core/audio.js`, `core/model.js`, `core/storage.js`; Arrow Lab `js/listen/programs.js`, `mp3.js`, `js/strings.js`, `data/listen.json`.
- **Another game:** add an entry to `GAMES` in `games.js` and its audio cache to `sw.js`. The sound must be MP3, mono, 24 kHz, 48 kbit/s.
- **Test:** `python test_listen_all.py` (needs playwright and ffmpeg) plays all three with the real files next to this site.
