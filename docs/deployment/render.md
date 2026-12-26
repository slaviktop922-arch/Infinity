# Infinity on Render

Infinity uses **one shared Render web service** for the web UI, FastAPI API, Google sign-in, and both assistant profiles. Jarvis and Ultron send requests to the same backend, while the selected assistant header keeps their persona and account storage separate. You do not need two Render services.

Create a **new** service from the `slaviktop922-arch/Infinity` repository using this repository's `render.yaml` Blueprint. Select the deployment branch that contains the Render setup changes. Do not repoint or overwrite the existing OpenUltron or Jarvis services.

## Required environment variables

The Blueprint supplies these values or prompts for them:

| Variable | Value |
|---|---|
| `PORT` | `10000` |
| `OPENJARVIS_API_KEY` | Generated automatically by Render; keep it private |
| `OPENJARVIS_WEB_DEPLOYMENT` | `true` |
| `INFINITY_MULTIUSER_ENABLED` | `true` |
| `GOOGLE_CLIENT_ID` | OAuth 2.0 Client ID from Google Cloud |
| `GOOGLE_CLIENT_SECRET` | Matching OAuth 2.0 Client secret |
| `GOOGLE_REDIRECT_URI` | `https://<service-name>.onrender.com/api/auth/google/callback` |
| `GEMINI_API_KEY` | Google AI Studio API key |
| `OPENJARVIS_HOME` | `/home/openjarvis/.openjarvis` |

Keep all keys and OAuth secrets in Render's environment settings. Never put them in Git, frontend build variables, or the Android app.

## Additional model providers

The Docker image includes the shared cloud engine plus the OpenAI, Anthropic, and Google adapters. Gemini is the required startup provider. To make additional models available in the model picker, add the relevant secret under **Render → Infinity service → Environment**:

| Variable | Enables |
|---|---|
| `ANTHROPIC_API_KEY` | Claude models |
| `OPENAI_API_KEY` | OpenAI models |
| `OPENROUTER_API_KEY` | OpenRouter catalog/models |

Only add provider keys for services you have an account and API access for. The same provider key can serve either Jarvis or Ultron; each assistant still keeps its own identity and separate conversation/storage context. The app's selected model determines which provider is called.

## Google sign-in setup

1. In Google Cloud Console, configure the OAuth consent screen and create an OAuth 2.0 Client ID with application type **Web application**.
2. Create the Render service first and copy its exact public hostname.
3. Set `GOOGLE_REDIRECT_URI` to `https://<exact-hostname>/api/auth/google/callback`.
4. Add that exact URL under **Authorized redirect URIs** for the Google OAuth client.
5. Copy the Client ID and Client secret into Render as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
6. Keep `INFINITY_MULTIUSER_ENABLED=true`, save the variables, and redeploy.

Google sign-in is enabled only when the feature flag, server API key, client ID, client secret, and redirect URI are all present. Keep the service to one instance: the temporary Android OAuth handoff code is held in process memory and is single-use.

## Android connection

After deployment, copy the service's public URL, for example `https://<exact-hostname>.onrender.com`. In Infinity's server settings, set this as the server URL. Use the app's Google sign-in flow when prompted. Do not paste the Render API key into a public chat or commit it to the repository.

## Storage and free-plan limitations

The Blueprint starts on Render's Free plan. Free web-service filesystems are ephemeral, so SQLite sync data and user memory under `OPENJARVIS_HOME` can be lost when the service spins down or is redeployed. Free instances may also sleep and take time to wake. This is suitable for initial connectivity testing, not durable personal memory or cross-device sync.

For durable data, use a Render plan that supports a persistent disk and mount it at exactly `/home/openjarvis/.openjarvis`, or migrate the sync database and memory to managed storage. A second web service does not solve persistence.

## Assistant isolation

The server validates the assistant profile and scopes runtime state by both verified Google subject and assistant:

`users/<account-hash>/assistants/jarvis/`

`users/<account-hash>/assistants/ultron/`

Jarvis and Ultron therefore share infrastructure without silently sharing persona prompts, memory, agent databases, traces, or sync state. The current browser sync route stores Jarvis chat state; Ultron's voice history and HUD settings remain in Ultron's own storage.
