# Jerry's Portfolio

Personal site of Jerry Yu: UC Santa Cruz biology student (bioinformatics minor), digital artist and 2D animator.
Plain static files, no build step, no trackers, no third-party scripts.

| Path | What it is |
| --- | --- |
| `index.html`, `assets/site.css` | Homepage: About, Research Interests, Art & Animation, Contact (no JavaScript) |
| `assets/exploded.js`, `assets/motion3d.css` | Exploded view: one shot splits into a 3x3 of tiles that flip to nine subscenes, then lock back (scroll-driven) |
| `assets/flythrough.js` | Fly-through: a camera flies down a corridor of the site's pages. Uses HTML-in-Canvas (`<canvas content="drawable">` + `drawElementImage`) where Chrome supports it, CSS 3D everywhere else |
| `media/exploded/` | `subscenes.mp4`: the nine subscenes in one 3x3 mosaic video, so only two videos decode |
| `desk/` | Interactive 3D studio with a simulated desktop (three.js, self-hosted in `desk/vendor/`) |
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

## HTML-in-Canvas
The fly-through draws real, clickable HTML into a canvas in Chromium builds with the experimental HTML-in-Canvas API
(Chrome: enable `chrome://flags/#canvas-draw-element`). The HUD shows which renderer is running. Other browsers get the CSS 3D version.

## Run locally
    node server.js        # then open http://localhost:5173

three.js © three.js authors, MIT License.
