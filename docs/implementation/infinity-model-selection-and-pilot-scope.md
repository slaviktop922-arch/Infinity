# Infinity implementation scope: dual assistants, model controls, and Pilot

This branch tracks the user's requested Infinity changes. Work only in `slaviktop922-arch/Infinity`; do not modify the original Jarvis or OpenUltron repositories. Do not deploy Render as part of this work.

## 1. First-run and assistant switching

- On the first launch after installation, show a one-time choice: Jarvis or Ultron.
- Load the chosen assistant, then open its chat. Do not ask for this choice again on later launches.
- On later launches, restore the last-used assistant.
- Add a clear assistant-switch action in each assistant's settings: Jarvis offers "Go to Ultron"; Ultron offers "Go to Jarvis".
- Switching must stop the previous assistant and load the selected assistant.
- Keep each assistant's persona, memory/history, model choice, effort choice, voice preferences, and assistant-specific settings isolated. Shared infrastructure is allowed; shared identity/state is not.

## 2. Model selector and request routing

- Add a real, working model selector inside both assistants' chat UI, matching the reference screen-recording supplied by the user; reproduce only the model selector, effort control, and related model list, not unrelated ChatGPT interface elements.
- The selected model and effort must be persisted separately for Jarvis and Ultron.
- The selector must affect actual server requests, not merely the displayed label.
- Remove the old model-selection button/badge from the Jarvis left sidebar and replace it with the new in-chat selector.
- Keep model selection scoped to text chat until the user explicitly decides whether it should also appear in voice controls.
- Candidate Claude routing reference supplied by the user: Haiku for simple tasks, Sonnet for ordinary tasks, Opus for complex tasks, Fable for exceptional tasks. Verify model IDs, availability, supported effort parameters, pricing and API constraints against current official documentation before enabling. Do not use Mythos or invent an API ID for it.
- Keep provider API keys server-side; never ship them in frontend code or the APK.
- Add safe fallback handling for transient provider errors, respecting retry-after and avoiding blind retries of side-effecting actions. Do not switch models to mask authentication, billing, permission, or invalid-request errors.
- Do not claim model-weight training. Learning feedback is a separate feature and must remain assistant-isolated.

## 3. Assistant loading experiences

- Give Jarvis and Ultron distinct loading experiences when each is started.
- Switching assistants should stop the old assistant and show the selected assistant's loading experience before entering its chat.
- Preserve the existing visual identity and unrelated functionality.

## 4. Pilot Mode: device-local Android control

- In the Android APK, Ultron Pilot must be able to control the Android device on which Ultron is running, not only a paired desktop PC.
- Use Android Accessibility only after the user explicitly enables the service in Android settings. Never bypass or hide Android permission prompts.
- This full-device Android control is APK-only. Do not add control of other Android apps to the mobile-browser version.
- On desktop, preserve the existing desktop/Chrome Pilot capabilities and their permission boundaries.
- Pilot must be available only while Ultron is the selected assistant. It must be inactive/unavailable while Jarvis is selected and stop when switching away from Ultron.
- Provide a clearly visible red STOP control in the top Pilot panel. Pressing STOP must immediately cancel the current operation, disconnect any in-flight request where possible, prevent further actions from the current run, and leave Pilot stopped until the user explicitly starts it again.
- Preserve existing safety checks around passwords, banking/payment screens, permission screens, destructive or consequential actions, and user confirmations. Never type passwords or bypass security controls.
- Voice commands to Pilot should be handled by the currently active Ultron session and routed to the device where that Ultron APK session is running.

## 5. Ultron response wording

- Replace the malformed English fallback message "no one AIs not answered try it" with natural English, e.g. "No AI responded. Please try again in a moment."

## 6. Safety and screenshot-dependent UI

- Android Pilot must not operate apps that Android identifies as games. It also keeps existing protections for password, banking/payment, permission, and other sensitive screens.
- Do not instruct users to bypass Android's restricted-settings or Accessibility safeguards. The user must follow Android's own permission flow and only enable Accessibility for apps they trust.
- The model-selector UI should follow the supplied screen recording. Do not copy unrelated ChatGPT interface elements or imply ChatGPT subscription entitlements in Infinity; describe provider/API availability neutrally.

## 7. Scope and validation

- Do not rewrite the app from scratch or remove unrelated tabs/features.
- Keep Jarvis and Ultron distinct, and keep their original repositories untouched.
- Work in focused commits on this feature branch. Do not merge into `main` until checks pass and the user approves the resulting changes.
- Run relevant frontend tests/build and Android build where possible. Report exactly which checks passed; do not claim a successful APK or working feature without a successful build/test and verification.
- Do not deploy Render unless the user explicitly asks.
