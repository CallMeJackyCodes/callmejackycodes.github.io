# Studio credits and licences

Everything not listed here (the room, desk, PC, keyboard, lamp, books, zebra haworthia, acrylic blocks, the phone, the
headset, the card binder and its original trading-card designs, papers and notes, textures in `tex/`)
is modelled or generated for this site. The PBR textures in `tex/` are procedural and tileable, made by `tools/make-textures.py` (python3 + numpy + Pillow).

| Asset | Where | Author / source | Licence |
| --- | --- | --- | --- |
| Houseplant (`models/DiffuseTransmissionPlant.glb`) | corner by the bookcase | Eric Chadwick, Darmstadt Graphics Group; Rico Cilliers (Khronos glTF Sample Assets) | CC BY 4.0 (model), CC0 (textures) |
| Speaker (`models/BoomBox.glb`) | wall shelf | Microsoft (Khronos glTF Sample Assets) | CC0 1.0 |
| Chair (`models/SheenChair.glb`) | reading corner | Eric Chadwick, Wayfair LLC (Khronos glTF Sample Assets) | CC0 1.0 |
| Water bottle (`models/WaterBottle.glb`) | desk | Microsoft (Khronos glTF Sample Assets) | CC0 1.0 |
| Daytime view (`hdr/park/`) | outside the window | Emil Persson, aka Humus, http://www.humus.name (see `hdr/park/readme.txt`) | Free for non-commercial use with credit |
| Night sky (`hdr/moonless_golf_1k.hdr`) | outside the window at night | Poly Haven (via the three.js examples) | CC0 1.0 |
| three.js and add-ons (`vendor/three.module.js`, `vendor/addons.js`) | renderer | three.js authors | MIT |
| three-gpu-pathtracer, three-mesh-bvh (`vendor/pathtracer.js`) | Path trace mode | Garrett Johnson | MIT |

The three game posters on the window wall (Subnautica, Genshin Impact, Elden Ring; `js/posters.js`) are original fan posters
drawn for this site in code. They are not official art and use no official artwork or logos; the game names are trademarks of their owners.

Models were re-exported with glTF-Transform (textures resized to 1024 px, no compression extensions, so the page's
Content-Security-Policy can stay strict).
