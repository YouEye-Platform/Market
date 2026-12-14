#!/usr/bin/env bash
# OpenCodex's data: the providers in config.json (ids, adapters, on/off, whether a key is set, model counts; never the
# keys), then its data files hashed. Not compared: config.json's bytes (the start script and the
# server rewrite it at every start; its providers are compared above), and what the server rewrites at every start
# (its pid, runtime and socket files, the local-credential observers, the telemetry state, the spend-ledger owner):
# left out.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
tmp="/tmp/youeye-check-$APP_ID-$$-config"
box "rm -rf $tmp && mkdir -p $tmp && $(pull app-opencodex /home/bun/.opencodex/config.json $tmp/config.json) >/dev/null && python3 -I - $tmp/config.json; rc=\$?; rm -rf $tmp; exit \$rc" <<'PY'
import json, sys
c = json.load(open(sys.argv[1]))
print("config defaultProvider", c.get("defaultProvider", "-"))
for pid, p in sorted((c.get("providers") or {}).items()):
    print("config provider", pid, p.get("adapter", "-"), "off" if p.get("disabled") else "on",
          "key" if p.get("apiKey") else "no-key", "models", len(p.get("models") or []), p.get("baseUrl", "-"))
print("config apiKeys", len(c.get("apiKeys") or []))
PY
# The data files one by one: the folder holds live sockets (run/, fixed by upstream at $OPENCODEX_HOME/run) that a
# copy of the whole folder fails on. A file that isn't there yet prints "absent" (sign-in stores appear at a sign-in).
H=/home/bun/.opencodex
for f in auth.json codex-accounts.json usage.jsonl spend-ledger.jsonl spend-ledger.salt quota-pool-identity.json \
    config-mutation.sqlite local-credential-publication.sqlite codex-affinity.sqlite; do
  # codex-affinity.sqlite: the server rewrites its bytes at every start (same rows): shown, not compared.
  mark=; [ $f = codex-affinity.sqlite ] && mark='~ '
  box "rm -rf $tmp && mkdir -p $tmp && { $(pull app-opencodex $H/$f $tmp/f) >/dev/null 2>&1 && sha256sum $tmp/f | cut -c1-16 || echo absent; }; rm -rf $tmp" \
    | sed "s#^#${mark}file $H/$f #"
done
box "rm -rf $tmp && mkdir -p $tmp && { $(pull app-opencodex $H/ocx-homes $tmp -r) >/dev/null 2>&1 && cd $tmp/ocx-homes && find . -type f -exec sha256sum {} + | sort -k2 | cut -c1-16,65- || echo absent; }; rm -rf $tmp" \
  | sed "s#^#file $H/ocx-homes #"
files_snapshot app-opencodex /home/bun/.codex -not -name "'*.claim.sqlite'"
