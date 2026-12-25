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
- Jarvis's opt-in YouTube Agent tools (search, public video metadata, and canonical links) have been ported and are attached to a compatible chat agent when enabled.
- The bundled YouTube Agent remains disabled by default; set `OPENJARVIS_YOUTUBE_AGENT=1` before starting the server to opt in. Its state can also be persisted beneath the runtime config directory.

## Not yet complete

- Jarvis-specific backend features have not all been ported into the Ultron runtime.
- The Jarvis account, Google sign-in, and cross-device sync changes still need a careful integration.
- The final switcher UX needs a full UI review.
- YouTube tools still need a full end-to-end check with the configured server agent and network capability policy.
- Voice, Android, desktop, and hosted web flows still need end-to-end verification against both assistant profiles.
- CI for the current pull request is still running; no merged/released Infinity build is available yet.

## Integration rule

Only migrate a Jarvis capability after checking its implementation, dependencies, persistence, and security behavior. Do not copy whole overlapping directories across repositories. Keep the original Jarvis and OpenUltron repositories unchanged.
