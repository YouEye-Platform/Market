# Stremio presentation and source notices

Reviewed 2026-12-09 for stremio-docker 1.3.18.

- Image: docker.io/tsaridas/stremio-docker:v1.3.18 (https://github.com/tsaridas/stremio-docker, MIT, Andreas Tsaridas; LICENSE.upstream.txt), index sha256:719622eea74438a852f776ab2bce7261963d51edb3bc64e059e371cc39c601bb. It bundles Stremio's web player v6.2.0 (https://github.com/Stremio/stremio-web/tree/v6.2.0, GPL-2.0, Smart Code) and Stremio's streaming server 4.20.16 (Smart Code; MIT per its package.json), and a GPL build of ffmpeg (jellyfin-ffmpeg 4.4.1).
- icon.svg is Stremio's logo, copied unmodified from https://raw.githubusercontent.com/Stremio/stremio-shell/7d3edcea39eb5eadb403d6ad8d2aae1a99d02f31/images/stremio.svg (GPL-3.0 repository). Stremio's name and logo belong to Smart Code; they are used only to name the app and do not claim endorsement.
- YouEye copies or changes no upstream code: the start command makes a folder and a cache link, then runs the image's own start script; the environment is the image's documented one.
- screenshots/player.png and screenshots/subtitles.png are YouEye's own captures (2026-12-09) of Stremio's web player (GPL-2.0, Smart Code) from the pinned image on a test box, showing only Big Buck Bunny (Blender Foundation, CC BY 3.0) and the player's settings page; upstream's own pictures show commercial films.
- Exact asset hashes are in asset-provenance.json.
