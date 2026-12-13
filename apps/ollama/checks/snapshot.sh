#!/usr/bin/env bash
# Ollama's data: the installed models (each manifest under /root/.ollama/models/manifests names a model and pins its
# layers by digest, so a model that was downloaded again or changed shows here) and the server's public key. Read from
# the volume, so the app may be stopped. The blobs are only counted: an update must not download them again.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
c=app-$APP_ID
tmp="/tmp/youeye-check-$APP_ID-$$-ollama"
box "rm -rf $tmp && mkdir -p $tmp && $(pull "$c" /root/.ollama/models/manifests "$tmp" -r) >/dev/null 2>&1; \
  $(pull "$c" /root/.ollama/id_ed25519.pub "$tmp/id_ed25519.pub") >/dev/null 2>&1; true"
box "python3 -I - $tmp; rc=\$?; rm -rf $tmp; exit \$rc" <<'PY'
import hashlib, os, sys
root = sys.argv[1]
manifests = os.path.join(root, "manifests")
models = []
for dirpath, _, files in os.walk(manifests):
    for name in files:
        path = os.path.join(dirpath, name)
        rel = os.path.relpath(path, manifests)
        models.append((rel, hashlib.sha256(open(path, "rb").read()).hexdigest()[:16]))
print("models", len(models))
for rel, digest in sorted(models):
    print("model", rel, digest)
key = os.path.join(root, "id_ed25519.pub")
print("server key", hashlib.sha256(open(key, "rb").read()).hexdigest()[:16] if os.path.exists(key) else "missing")
PY
