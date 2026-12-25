# Deploying Infinity on Render

Create a **new** Render Web Service from the `feature/infinity-dual-assistant-foundation` branch. Do not repoint or overwrite the existing Jarvis or OpenUltron services.

The repository includes a `render.yaml` Blueprint for the Infinity service. It keeps the web UI, FastAPI API, Google OAuth callback, and sync API on one origin.

## Environment variables

The Blueprint defines these values:

| Variable | Value / action |
|---|---|
| `PORT` | `10000` (set by Blueprint) |
| `OPENJARVIS_API_KEY` | Generate a unique secret for this Infinity service; the Blueprint requests one automatically |
| `OPENJARVIS_WEB_DEPLOYMENT` | `true` |
| `INFINITY_MULTIUSER_ENABLED` | `true` |
| `GOOGLE_CLIENT_ID` | Add the OAuth 2.0 Client ID from Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Add the matching OAuth client secret; never commit it to Git |
| `GOOGLE_REDIRECT_URI` | `https://<your-service>.onrender.com/api/auth/google/callback` using the actual Render hostname |
| `GEMINI_API_KEY` | Add the Google AI Studio API key used by the hosted model |
| `OPENJARVIS_HOME` | `/home/openjarvis/.openjarvis` (set by Blueprint) |

The three Google values are marked `sync: false` because they are secrets / environment-specific values and must be entered in Render.

## Google Cloud OAuth setup

1. Create an OAuth client with application type **Web application**.
2. Add the exact Render callback URL above to **Authorized redirect URIs**.
3. Add the Infinity Render origin to **Authorized JavaScript origins** if the Google console requests it.
4. Put the client ID, client secret, and exact callback URL into the Render environment.
5. Deploy and open the service URL. Infinity should show **Continue with Google** before loading the account UI.

## Storage warning

The Blueprint currently uses SQLite under `OPENJARVIS_HOME`. Render's Free filesystem is ephemeral, so the sync database can be lost when the service restarts or is replaced. The account/assistant partitioning is implemented, but durable cross-device sync requires either a persistent disk on an eligible Render plan or a managed database. Do not treat Free-plan SQLite as permanent storage.

## Isolation

Google subject and assistant profile both participate in the runtime data path. Each account has separate `jarvis` and `ultron` storage. The Google client secret and API key stay server-side; browser code uses an HttpOnly session cookie.
