# Board imagery (Orgvue, 3 Dec 2026)

`make_images.py <out-folder>` writes the Orgvue banners (one per story board) and the section tiles as SVG. Change the palette constants, the `banner(...)` titles and the `tile(...)` icons per client; the mark in `MARK` is Orgvue's, so replace it with the client's own traced mark.

Then render to PNG with headless Edge and push the PNGs to `mikebenaron/vp-pigment-image-hosting/<client>/` (see `references/boards.md`, "Dividers and imagery"). Never host the SVGs: GitHub serves them as plain text.
