# qBittorrent assets

Reviewed 2026-10-23 for 5.3.0. Official release https://github.com/qbittorrent/qBittorrent/releases/tag/release-5.3.0 . Tagged COPYING retained as LICENSE.upstream.txt: source GPL-2.0-or-later, binary/assets GPL-3.0-or-later with OpenSSL exception. Full GPL texts retained alongside it. Container documentation https://docs.linuxserver.io/images/docker-qbittorrent/ ; LinuxServer 5.3.0_v2.1.2-ls484 source b796e93fda73f62dbf46c2efb45734769aba25e0.

icon.svg is qBittorrent's own logo, copied unmodified from
https://raw.githubusercontent.com/qbittorrent/qBittorrent/release-5.3.0/dist/unix/menuicons/scalable/apps/qbittorrent.svg
(GPL, see COPYING.GPLv2 and COPYING.GPLv3: qBittorrent's binaries are GPLv3+ because of GPLv3+ assets such as images; 2026-11-24).

Both screenshots are our own captures on YouEye test boxes with demo data only (no personal data or credentials):
the WebUI sign-in page, and the transfer list at qBittorrent 5.3.0 (linuxserver 5.3.0_v2.1.2-ls488, 2026-11-24) with
two legal Debian 13.8.0 netinst torrents. qBittorrent 5.3.1 and 5.3.2 (bug-fix releases) leave both views unchanged. UI
attributed to the qBittorrent project under GPL-3.0-or-later. Exact hashes are in asset-provenance.json.

agents-guide.json was written by YouEye on 2026-12-31 from qBittorrent's source at the tag we ship,
https://github.com/qbittorrent/qBittorrent/tree/release-5.3.2/src/webui (GPL, as above). qBittorrent has no API
description of its own in the repository. The Market publishes a shortened form of it (docs/agents.md).
