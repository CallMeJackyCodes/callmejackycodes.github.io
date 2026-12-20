# Third-party libraries on the homepage

The site is plain static HTML with a strict Content-Security-Policy (`script-src 'self'`, no CDNs, no WebAssembly on the
homepage). Every library is bundled into a self-hosted file and loaded only when its section is near the viewport.
Rebuild the bundles with `node tools/build-vendor.mjs`.

| Library | Version / source | Licence | Where it's used | Files | How to remove |
|---|---|---|---|---|---|
| **Pretext** (Cheng Lou) | `@chenglou/pretext` 1.0.0 (npm, pinned) · https://github.com/chenglou/pretext | MIT | Research section: the note flows around a drifting painted circle | `assets/flowtext.js`, `assets/flowtext.css`, bundle `assets/vendor/pretext.js` (93 KB, 40 KB gzipped, lazy) | Delete `<div class="flow" …>` wrapper back to the `<p class="research-note reveal">`, remove the two `flowtext` tags from `index.html`, delete the files, remove the `[data-flow-text]` exclusion in `assets/site.js` PARAS, `npm uninstall @chenglou/pretext` |
| **Canvas UI** Retro Dither (David Haz) | Copied, not installed, from https://github.com/DavidHDev/canvas-ui commit `004b833` (2026-12-02), vanilla WebGL build | **MIT + Commons Clause** (see `components/canvasui/LICENSE.md`): free to use in this website; you may not sell, sublicense or redistribute the components themselves | Animation section: CRT dither lens over the "Watch the full films on YouTube" card | `components/canvasui/` (source), `assets/retro.js`, `assets/retro.css`, bundle `assets/vendor/retro-dither.js` (15 KB, 6 KB gzipped, lazy) | Remove the two `retro` tags from `index.html`, delete those files and `components/canvasui/`; the card is untouched HTML |
| **ShaderGradient** (look only) | Not installed: the package is React/Vue only. Recreated as a ~60-line WebGL shader | — (own code) | Contact section background | `assets/gradient.js`, `assets/gradient.css` | Remove the two `gradient` tags from `index.html`, delete the files |
| **Pokémon Cards CSS** (technique only) | Cloned to git-ignored `.reference/pokemon-cards-css` for study (commit `acb1197`); **no code, textures or art copied** | GPL-3.0 (reference clone only) | Game section: holographic foil on the "Dive for rare answers" card, own implementation | `assets/holo.js`, `assets/holo.css` | Remove `data-holo` from the card and the two `holo` tags; delete `.reference/` any time |
| **Spark** (World Labs) | **Skipped**: needs three ≥ 0.180; the 3D studio runs on three r160 (with GTAO, depth of field and a path tracer) and its WASM would need `'wasm-unsafe-eval'` in the CSP. No scan exists yet | MIT | Stand-in: point-cloud reveal of a painting, on the site's existing three r160 | `assets/cloud.js`, `assets/cloud.css` (loads `desk/vendor/three.module.js` lazily) | Restore the plain `art-head`, remove the two `cloud` tags, delete the files |
| esbuild | 0.25.12 (npm dev dependency, pinned) | MIT | Build tool only, never shipped | `tools/build-vendor.mjs` | `npm uninstall esbuild` once no bundles need rebuilding |

## Adding Spark later
1. Put the scan at `media/scan/scan.spz` (keep it small: a few MB).
2. Upgrade three.js for the whole site to ≥ 0.180 (studio included) and re-test the studio: post-processing passes and the
   path tracer have version-specific APIs.
3. Add `'wasm-unsafe-eval'` to the homepage CSP (still blocks JS `eval`).
4. Swap `cloud.js`'s point sampling for Spark's `SplatMesh` + `SparkRenderer`, keeping the same lazy-load, pause and
   dispose logic and the poster fallback.
