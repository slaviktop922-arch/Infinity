# INFINITY

**Two minds. One system.**

Infinity brings Jarvis and Ultron together while keeping them independently usable.

## Assistant identities

- **Jarvis** is the conversational assistant: thoughtful, composed, explanatory, and focused on planning and clear communication.
- **Ultron** is the voice-first assistant: direct, analytical, action-oriented, and concise.
- The user can switch between them without replacing one identity with the other.

## Integration principles

1. Keep the original Jarvis and OpenUltron repositories unchanged.
2. Build the combined product only in this repository.
3. Share infrastructure where it is safe and useful: model providers, approved tools, connectors, and runtime services.
4. Keep each assistant's persona, voice preferences, interface, and conversation history distinct.
5. Do not silently merge personal memories or histories.
6. Keep the existing Ultron voice/Pilot experience intact while Jarvis is integrated.
7. Test each assistant on its own and test switching before treating the integration as complete.

## Current foundation

The initial Infinity import is the OpenUltron codebase. Jarvis capabilities are being integrated incrementally rather than copied over the same file paths, because the two repositories share much of their upstream structure but have divergent implementations.

See [the dual-assistant architecture](docs/architecture/infinity-dual-assistants.md) for the staged plan.
