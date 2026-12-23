#!/usr/bin/env bash
# Navidrome's data: its SQLite database (rows hashed per table). Shown, not compared: goose_db_version (grows with a
# migration), what a start-up scan rewrites (library, folder, property, tag counts, the search index, artwork
# look-ups) and what a sign-in or a player rewrites (user, player).
# A snapshot from before 0.66.0 differs from one after it in every table with a date (text became Unix milliseconds).
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
sqlite_snapshot app-navidrome /data/navidrome.db goose_db_version library folder property library_tag user player \
  library_artist artwork item_artwork artwork_queue \
  {media_file,album,artist}_fts{,_data,_idx,_docsize,_config}
