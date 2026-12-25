# Infinity dual-assistant architecture

## Product model

Infinity is one application containing two independent assistants:

| Assistant | Primary experience | Identity |
|---|---|---|
| Jarvis | Conversational assistant and planning workspace | Calm, thoughtful, tactful, explanatory |
| Ultron | Voice-first assistant and its existing HUD/Pilot experience | Direct, analytical, concise, action-oriented |

The selector changes the active assistant profile. It must not replace one assistant with the other or erase the inactive assistant's state.

## Shared foundation

The runtime can share model/provider adapters, network clients, approved tools, integrations, and application services. Shared code must not implicitly combine assistant identities.

## Separate state

- Jarvis chat conversations remain in the Jarvis/OpenJarvis conversation store.
- Ultron's voice history and voice settings remain in Ultron's existing storage.
- Persona selection is explicit and is sent to the server as a validated profile ID.
- Any future shared memory or cross-assistant handoff must be explicit and traceable; no silent history or memory merge.

## Integration stages

1. Establish Infinity on the imported OpenUltron foundation and preserve both source repositories.
2. Add explicit Jarvis and Ultron profile definitions and a UI switch.
3. Route chat requests through the selected profile while retaining the existing Ultron voice/Pilot path.
4. Port Jarvis-only features in isolated commits, resolving conflicts intentionally instead of overlaying whole directories.
5. Add tests for profile selection, conversation isolation, voice behavior, authentication, and app builds.
6. Enable deployment only after the combined build and both assistant paths pass verification.

## Compatibility and fallback

Until a feature has been migrated and tested, the existing OpenUltron behavior remains the fallback. A failed Jarvis integration must not make Ultron unusable; the original Jarvis and OpenUltron repositories remain untouched.
