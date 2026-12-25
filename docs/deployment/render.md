# Infinity on Render

Infinity uses one Render web service for the web app, FastAPI backend, Google OAuth endpoints, and cross-device sync. You do **not** need a separate Render service just for Google login or sync.

Create a **new** service from the `slaviktop922-arch/Infinity` repository and this repository's `render.yaml`. Do not create a separate Render service for Google login or sync. Leave your existing OpenUltron Render service unchanged; the new service is separate and has its own API key and environment variables.

## Environment variables

The Blueprint supplies these values or prompts for them:

| Variable | Value |
|---|---|
| `PORT` | `10000` |
| `OPENJARVIS_API_KEY` | Generate a secret in Render |
| `OPENJARVIS_WEB_DEPLOYMENT` | `true` |
| `INFINITY_MULTIUSER_ENABLED` | `true` |
| `GOOGLE_CLIENT_ID` | OAuth 2.0 Client ID from Google Cloud |
| `GOOGLE_CLIENT_SECRET` | OAuth 2.0 Client secret from Google Cloud |
| `GOOGLE_REDIRECT_URI` | Exact callback URL shown below |
| `GEMINI_API_KEY` | Google AI Studio API key for the server's model |
| `OPENJARVIS_HOME` | `/home/openjarvis/.openjarvis` |

Keep the API key, Google client secret, and Gemini key in Render's environment settings. Do not put them in frontend code, Git, or the Android app.

## Google OAuth setup

1. In Google Cloud Console, configure the OAuth consent screen and create an OAuth 2.0 Client ID with application type **Web application**.
2. After the Infinity service has a public URL, set `GOOGLE_REDIRECT_URI` to:

   `https://infinity-gemini.onrender.com/api/auth/google/callback`

   Replace the host with the exact public URL shown on your Render service if it differs.
3. Add that exact same URL under **Authorized redirect URIs** for the Google OAuth client.
4. Copy the client ID and client secret into Render as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
5. Keep `INFINITY_MULTIUSER_ENABLED=true`, then redeploy the service.

Google sign-in is enabled only when the feature flag, API key, client ID, client secret, and redirect URI are all present. Until then the backend keeps the multi-user routes disabled. Keep the service at one instance: the temporary Android OAuth handoff code is held in process memory and is single-use.

## Data persistence is required for sync

The service can start on Render's free plan, but free web-service storage is ephemeral. The SQLite sync database and user memory stored under `OPENJARVIS_HOME` can be lost when a free instance spins down or is redeployed. That is not suitable for durable cross-device sync.

For persistent data, use a Render plan that supports a persistent disk and mount it at exactly:

`/home/openjarvis/.openjarvis`

Keep `OPENJARVIS_HOME` set to that same mount path. Alternatively, migrate the sync database and user memory to an external managed database/storage service. A second Render web service does not solve persistence by itself.

## Isolation model

The server scopes runtime storage by both the verified Google subject and the selected assistant:

`users/<account-hash>/assistants/jarvis/`

`users/<account-hash>/assistants/ultron/`

Jarvis and Ultron therefore have separate memory, agent databases, traces, and sync state. The browser sync endpoint currently syncs Jarvis chat settings and conversations; Ultron's voice history and HUD settings remain in its own storage.

## Android

The Android app retains the existing Ultron HUD. It does not add a separate Jarvis chat screen. Google sign-in on Android requires the app to be configured with the Infinity server URL; without that remote URL configured, the app continues in its existing local/paired-PC mode.
