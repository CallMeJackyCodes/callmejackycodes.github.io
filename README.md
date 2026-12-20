# Jerry's Portfolio

Personal site of Jerry Yu: UC Santa Cruz biology student (bioinformatics minor), digital artist and 2D animator.
Plain static files, no build step, no trackers, no third-party scripts.

| Path | What it is |
| --- | --- |
| `index.html`, `assets/site.css` | Homepage: About, Research Interests, Art & Animation, Contact (no JavaScript) |
| `assets/exploded.js`, `assets/motion3d.css` | Exploded view: one shot splits into a 3x3 of tiles that flip to nine subscenes, then lock back (scroll-driven) |
| `assets/flythrough.js` | Fly-through: a camera flies down a corridor of the site's pages. Uses HTML-in-Canvas (`<canvas content="drawable">` + `drawElementImage`) where Chrome supports it, CSS 3D everywhere else |
| `media/exploded/` | `subscenes.mp4`: the nine subscenes in one 3x3 mosaic video, so only two videos decode |
| `desk/` | Jerry's Studio: physically based 3D room with a simulated desktop (three.js, self-hosted in `desk/vendor/`). Credits and licences: `desk/CREDITS.md` |
| `assets/motion.js`, `assets/motion.css` | Homepage motion system: the animation principles and UX laws, mapped one by one at the top of `motion.js` |
| `tools/make-textures.py` | Regenerates the studio's procedural PBR textures (`desk/tex/`) |
| `desk/js/content.js` | Text and files shown on the simulated desktop (CV, folders, links) |
| `media/art/` | Paintings shown on both pages |
| `media/clips/`, `media/loop.mp4`, `media/poster.jpg` | Animation clips and reel |
| `images/animation/` | Drop animation stills here (see the placeholders in `index.html`) |

## Adding images safely
Strip metadata (GPS, camera, editing paths) before committing. One way, with ffmpeg:

    ffmpeg -i input.jpg -map_metadata -1 -q:v 2 media/art/new-piece.jpg

## Security
- Strict Content-Security-Policy on every page: self-hosted resources only, no inline scripts, `object-src 'none'`.
- External links use `rel="noopener noreferrer"`. No forms, no `eval`, no `innerHTML` with dynamic content
  (the desktop builds its UI with `desk/js/dom.js`, which inserts all text as text).

## The studio renderer
- PBR materials (MeshPhysicalMaterial): clearcoat walnut, oak floor, brushed aluminium, sheen fabrics, glass and acrylic with
  real transmission and thickness (the PC's 4 mm smoked side panel, the acrylic art blocks).
- Light: a low sun that sweeps slowly through the window with soft shadows, a sky area light, the desk lamp's spotlight,
  monitor and RGB glow. Image-based lighting is captured from the room itself with a cube camera (two bounces).
- Post: HDR, ACES tone mapping, ground-truth ambient occlusion, depth of field, bloom, and a lens pass
  (vignette, film grain, slight chromatic aberration). Quality presets: Ultra / High / Balanced.
- **Path trace** button: freezes the camera and renders the frame with a progressive GPU path tracer
  (global illumination, refraction, sky light through the window).
- Golden hour (photographic park cubemap outside) or Night rain (HDR night sky, rain on the glass, lightning).
- Use `desk/?q=ultra`, `?mood=night` or `?view=desk` to open straight into a setting.

## HTML-in-Canvas
The fly-through draws real, clickable HTML into a canvas in Chromium builds with the experimental HTML-in-Canvas API
(Chrome: enable `chrome://flags/#canvas-draw-element`). The HUD shows which renderer is running. Other browsers get the CSS 3D version.

## Run locally
    node server.js        # then open http://localhost:5173

three.js © three.js authors, MIT License.
