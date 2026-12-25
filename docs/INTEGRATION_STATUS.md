# Infinity integration status

**Current milestone: dual-assistant foundation (in progress).**

## Available in this branch

- OpenUltron is the imported base for the Infinity repository.
- A distinct Jarvis persona and a distinct Ultron persona are defined.
- Desktop chat requests carry a validated assistant profile ID.
- The main chat route selects Jarvis; the existing `/ultron` HUD route selects Ultron.
- The Android entry point still opens the existing Ultron HUD only.
- Jarvis and Ultron histories remain in their existing separate stores.
- The Ultron voice/Pilot implementation has not been replaced.
- Google OAuth routes, signed sessions, and server-side sync endpoints are ported into the Infinity API.
- Runtime data directories are isolated by Google account and assistant profile.
- The existing Android HUD has an optional Infinity server URL field; local/paired-PC mode still starts when it is left blank.
- Jarvis's opt-in YouTube Agent tools (search, public video metadata, and canonical links) have been ported and are attached to a compatible chat agent when enabled.
- The bundled YouTube Agent remains disabled by default; set `OPENJARVIS_YOUTUBE_AGENT=1` before starting the server to opt in. Its state can also be persisted beneath the runtime config directory.
- The hosted web app now checks the Google session before opening the UI, namespaces the active account locally, provides sign-out, and starts cross-device sync only after successful authentication.

## Not yet complete

- Jarvis-specific backend features have not all been ported into the Ultron runtime.
- Google OAuth, account-scoped storage, and Jarvis chat sync have been ported; the end-to-end sign-in and sync flows still need CI and real-device verification.
- The final switcher UX needs a full UI review.
- YouTube tools still need a full end-to-end check with the configured server agent and network capability policy.
- Google OAuth still needs real credentials and a deployed Render URL before end-to-end browser sign-in can be verified.
- Render's current Free plan has ephemeral local storage. Durable sync needs a persistent disk on an eligible plan or a managed database; do not rely on the SQLite sync file surviving service restarts on Free.
- Android browser handoff, Google cookie exchange, and cross-device sync still need end-to-end verification on a real device and a persistent Render instance.
- CI for the current pull request is still running; no merged/released Infinity build is available yet.

## Integration rule

Only migrate a Jarvis capability after checking its implementation, dependencies, persistence, and security behavior. Do not copy whole overlapping directories across repositories. Keep the original Jarvis and OpenUltron repositories unchanged.
