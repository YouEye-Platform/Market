#!/usr/bin/env bash
# Stremio beyond "the page opens": the server converts a film, and accepts its cache folder. Free of peers and other
# servers: the film is the HEVC sample in the server, and a torrent engine starts (and picks its cache folder) without
# finding anybody. About 15 seconds. Docs: docs/maintaining.md.
set -euo pipefail
ssh_box="${BOX_SSH:-ssh -o BatchMode=yes root@$1}"
$ssh_box bash -s <<'BOX'
c=app-stremio; s=http://127.0.0.1:11470; bad=0
id=verify$(date +%s)$$   # new every run: the server answers 500 for ever to an id it has destroyed
get() { incus exec "$c" -- wget -T 40 -qO- "$1" </dev/null 2>/dev/null; }
ok() { echo "ok: $1"; }; fail() { echo "FAILED: $1"; bad=1; }
get "$s/settings" | grep -q '"cacheRoot":"/var/cache/stremio"' && ok "the cache is outside the data folder" || fail "cacheRoot is not /var/cache/stremio"
q='mediaURL=http%3A%2F%2F127.0.0.1%3A11470%2Fsamples%2Fhevc.mkv&videoCodecs=h264&audioCodecs=aac&maxAudioChannels=2&maxWidth=640'
get "$s/hlsv2/$id/master.m3u8?$q" | grep -q 'video0.m3u8' && get "$s/hlsv2/$id/video0/init.mp4?$q" | grep -aq avc1 && ok "HEVC is converted to H.264" || fail "the HEVC sample is not converted"
get "$s/hlsv2/$id/destroy" >/dev/null || true
t=dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c
incus exec "$c" -- timeout 5 wget -qO /dev/null "$s/$t/create" </dev/null 2>/dev/null || true
incus exec "$c" -- sh -c "[ -d /var/cache/stremio/stremio-cache ] && [ ! -e /tmp/stremio-cache ] && [ ! -e /root/.stremio-server/stremio-cache ]" </dev/null && ok "the cache folder is used, no other one" || fail "the server keeps its cache somewhere else"
incus exec "$c" -- sh -c "[ -z \"\$(ls -A /root/.stremio-server/downloads 2>/dev/null)\" ]" </dev/null && ok "no downloads in the data folder" || fail "the server keeps downloads in the data folder"
get "$s/$t/remove" >/dev/null || true
exit $bad
BOX
