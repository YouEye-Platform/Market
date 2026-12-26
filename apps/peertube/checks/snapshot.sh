#!/usr/bin/env bash
# PeerTube's data: its database on the shared PostgreSQL and the videos, pictures and subtitles under /data. Shown, not
# compared: tables that move by themselves (sessions, views, jobs, plugins, the applied migrations, servers it heard of).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot peertube application oAuthToken oAuthClient plugin user videoView localVideoViewer videoJobInfo server actor userNotification
for folder in web-videos streaming-playlists original-video-files thumbnails avatars captions uploads; do
  files_snapshot app-peertube-main "/data/$folder"
done
