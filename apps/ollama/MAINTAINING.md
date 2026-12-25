# Maintaining Ollama (`ollama`)

## Upstream
- Project: https://github.com/ollama/ollama; image: `docker.io/ollama/ollama` (built by upstream; the plain tag
  `X.Y.Z`, never `:rocm` or `-rc` tags)
- Versions: semver (`0.40.22`); ours is the same, plus `.N` for a YouEye rebuild
- Release notes: https://github.com/ollama/ollama/releases (frequent: several releases a week)

## Data that matters
- `/root/.ollama` (one `data` volume): `models/manifests` and `models/blobs` (the downloaded models, GBs each) and the
  server's key pair `id_ed25519` (only used to sign requests to ollama.com). Kept across updates and in backups.
- `/root/.ollama/youeye/start.sh` is ours (`files:`), rewritten at every install, update and Models change.
- Checks: `checks/snapshot.sh` (each installed model's manifest by name and digest, the server key). An update must
  leave it identical: a changed digest means a model was downloaded again.

## How it is set up
- No login and no key: the API (and its OpenAI-compatible `/v1`) stays behind the YouEye gate; YouEye AI reaches it
  through `provides: ai-models` on port 11434. Don't add `public_access`, `ports:` or `lan_access`.
- The models are the owner's `models` input (Settings, Apps, Ollama, Keys and values), default `qwen3:4b`. The start
  script runs `ollama serve`, waits for it, pulls each listed model (a name without a tag is `:latest`), removes every
  installed model not on the list, logs a failed pull and carries on. It forwards TERM and INT to the server, so
  `time incus stop --timeout 60 app-ollama` takes seconds. A Models change re-renders env and restarts the app.
- GPU: `gpu: {use: [compute]}`; Vulkan is on by default in this image for AMD and Intel (`OLLAMA_VULKAN` defaults to
  true in `envconfig/config.go`); integrated GPUs stay off as upstream has them (`OLLAMA_IGPU_ENABLE` unset).
  `setup/gpu.yaml` restarts the app, because Ollama looks for GPUs when it starts.

## Updating
- Re-pin the index digest (`skopeo inspect --raw docker://docker.io/ollama/ollama:X.Y.Z | sha256sum`), bump `version:`.
- Read the release notes for changes to the models folder layout, `ollama list`'s output (the start script reads its
  first column) and the env names above.
- Test as an update on a box with a model: `checks/snapshot.sh` before and after identical, `/v1/models` lists it
  and `/v1/chat/completions` answers.

## Gotchas and past incidents
- 2026-12-13: first release. A template in `files:` can't use the shell's `${VAR}`: the start script uses `$VAR` and
  `printf | grep` instead of parameter expansion.
- 2026-12-14: needs YouEye 0.10.0 (`provides: ai-models`; the generator refuses it lower). Checked on 0.10.0-alpha.1:
  the box lists the app as provider `app-ollama` in YouEye AI for everyone its access admits, and a model test there
  answers. The pictures are our own (Ollama has no page): Settings, Apps, Ollama (the Models field) and YouEye AI's
  Test model answered by it. YouEye AI's page draws inside a shadow root, so a capture script waits with Playwright
  locators, not `document.body.innerText`. On a box updated from 0.9 the YouEye AI app updates on its own, after
  the System: until it is 0.10 the Control Panel logs `[app-providers] … platform_auth_invalid` or "an older release".
- 2026-12-17: the 0.40.23 runner could not install 0.40.22 on YouEye 0.6.23. Test Ollama updates on
  YouEye 0.10.0 or newer so the existing AI model provider can load.
- 2026-12-20: 0.40.25 (llama.cpp b13494, new model families; same image config). The update bot's box (YouEye
  0.6.23) can't install it (`requires >=0.10.0`), so Ollama updates keep coming to a person until it runs 0.10.
- 2026-12-25: 0.40.26 (llama.cpp b13665, tool calling fixes; same image config, no change to `envconfig`, the models
  folder or `ollama list`). `ollama run -x` is a terminal agent upstream; nothing here uses it.
  On a 6 GB box with many apps qwen3:4b barely fits: when memory runs out YouEye limits the app to what it uses at
  that moment and a chat times out (`limits.memory` on `app-ollama`). Compare speed on a clean box, or restart first.
