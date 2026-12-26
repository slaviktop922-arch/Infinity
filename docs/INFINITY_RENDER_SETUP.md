# Deploying Infinity on Render

Create a **new** Render Web Service from the Infinity repository's Render-ready branch using `render.yaml`. Do not repoint or overwrite the existing Jarvis or OpenUltron services.

One service hosts the frontend, API, Google sign-in, and both assistant profiles. Jarvis and Ultron remain separate: each request carries the selected assistant profile, and account data is stored separately.

## Render environment

The Blueprint configures:

| Variable | Value / action |
|---|---|
| `PORT` | `10000` |
| `OPENJARVIS_API_KEY` | Generated automatically by Render; keep private |
| `OPENJARVIS_WEB_DEPLOYMENT` | `true` |
| `INFINITY_MULTIUSER_ENABLED` | `true` |
| `GOOGLE_CLIENT_ID` | Google OAuth Web Client ID |
| `GOOGLE_CLIENT_SECRET` | Matching OAuth client secret |
| `GOOGLE_REDIRECT_URI` | `https://<exact-hostname>.onrender.com/api/auth/google/callback` |
| `GEMINI_API_KEY` | Google AI Studio API key |
| `OPENJARVIS_HOME` | `/home/openjarvis/.openjarvis` |

The Blueprint generates the Infinity API key. Enter the Google OAuth values and Gemini API key in Render when prompted. Never commit secrets or place them in the frontend.

### Optional provider keys

To enable additional model families, add these in Render's Environment settings:

- `ANTHROPIC_API_KEY` — Claude
- `OPENAI_API_KEY` — OpenAI
- `OPENROUTER_API_KEY` — OpenRouter

The Docker image includes the cloud provider adapters for these models. Gemini remains the required baseline provider so the service can start with the Blueprint's default model.

## Google OAuth

1. Create an OAuth 2.0 Client ID of type **Web application** in Google Cloud Console.
2. Create the Render service and copy its exact public hostname.
3. Set `GOOGLE_REDIRECT_URI` to `https://<exact-hostname>/api/auth/google/callback`.
4. Add the exact same callback under **Authorized redirect URIs** in Google Cloud.
5. Enter the Client ID, Client secret, and redirect URL in Render.
6. Save and redeploy. Infinity should then show **Continue with Google**.

## Android

After Render deploys, copy the public service URL and enter it as Infinity's server URL in the app settings. Complete Google sign-in when prompted. Do not enter the Render API key into frontend code or share it publicly.

## Storage note

The Blueprint starts on Render Free. Its filesystem is ephemeral, so SQLite sync data and user memory may be lost after spin-down or redeploy. Free instances may also sleep and take time to wake. For durable cross-device sync, use a persistent disk on an eligible plan mounted at `/home/openjarvis/.openjarvis`, or migrate the data to managed storage.

## Data separation

The server uses both the verified Google account and selected assistant profile. Jarvis and Ultron each have separate runtime folders and do not silently share persona or memory. The current sync route stores Jarvis chat state; Ultron voice history and HUD settings remain in Ultron's storage.
