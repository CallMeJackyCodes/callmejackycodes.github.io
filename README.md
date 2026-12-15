# Jerry's Portfolio

Personal site of Jerry Yu: UC Santa Cruz biology student (bioinformatics minor), digital artist and 2D animator.
Plain static files, no build step, no trackers, no third-party scripts.

| Path | What it is |
| --- | --- |
| `index.html`, `assets/site.css` | Homepage: About, Research Interests, Art & Animation, Contact (no JavaScript) |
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

## Run locally
    node server.js        # then open http://localhost:5173

three.js © three.js authors, MIT License.
