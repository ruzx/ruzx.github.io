# Additions to the Explorer

`npm run explorer` copies the Explorer from the folder shared with a colleague and then puts these files on top (`../explorer-additions.mjs`), so nothing here is lost by a new copy.

- `virtual-lab.html`, `assets/vlab/`: the virtual lab. Tasks, texts and instruments are in `assets/vlab/stations.js`; the room, controls and VR in `lab.js`; `three.min.js` is a reduced build of three.js r188 (MIT).
- `simulator.html`, `assets/sim/`: the HPLC and LC/Q-TOF simulator. `samples.js` holds compounds, samples and methods; `flights.js` the training flights and hidden faults; `model.js` the instrument (pump, column, detector, ion source, mass axis); `chem.js` masses and isotope patterns; `desk.js` the software windows, `icons.js` their icons; `bench.js` the 3D bench.
- `assets/lab-preview.webp`, `assets/sim-preview.webp`, `assets/vlab-preview.webp`: pictures for the two 3D cards on the first page.
- Small speed changes to `index.html`, `instruments.html`, `assets/common.js` and `assets/style.css` are made as text replacements in `explorer-additions.mjs`. If the original text has changed, the script says so and leaves that spot alone.
