// Must stay the first import: fills in crypto.randomUUID before any module uses it.
import './lib/polyfills';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoogleLoginScreen } from './components/GoogleLoginScreen';
import { accountStorageKey, setActiveAccount } from './lib/account-storage';
import { setActiveAssistant } from './lib/assistant-profile';
import {
  apiFetch,
  getApiKey,
  getBase,
  getConfiguredApiBase,
  initApiBase,
  isTauri,
} from './lib/api';
import { onPhone } from './lib/phone';
import { initAnalytics } from './lib/analytics';
import './index.css';

const root = createRoot(document.getElementById('root')!);
const isAndroidApp = isTauri() && onPhone();
const ANDROID_HANDOFF_KEY = 'infinity-google-handoff';
let appRendered = false;
let renderedSubject: string | null | undefined;

function applyTheme() {
  try {
    const raw = localStorage.getItem(accountStorageKey('openjarvis-settings'));
    const settings = raw ? JSON.parse(raw) : {};
    const theme = settings.theme || (isAndroidApp ? 'dark' : 'system');
    document.documentElement.classList.remove('dark', 'light');
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else if (theme === 'light') document.documentElement.classList.add('light');
  } catch { /* use system default */ }
}

function activateAccount(subject: string | null): void {
  // Resolve device-level connection details before changing the account namespace.
  const apiUrl = getBase();
  const apiKey = getApiKey();
  setActiveAccount(subject);
  if (!subject || !apiUrl) return;

  try {
    const storageKey = accountStorageKey('openjarvis-settings');
    const existing = JSON.parse(localStorage.getItem(storageKey) || '{}') as Record<string, unknown>;
    if (!existing.apiUrl) {
      localStorage.setItem(storageKey, JSON.stringify({
        theme: isAndroidApp ? 'dark' : 'system',
        ...existing,
        apiUrl,
        apiKey: typeof existing.apiKey === 'string' ? existing.apiKey : apiKey,
      }));
    }
  } catch (error) {
    console.error('Could not preserve the Infinity server address for this account', error);
  }
}

async function consumeAndroidGoogleCode(): Promise<string> {
  if (!isAndroidApp) return '';
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const result = await invoke<{ code?: string }>('plugin:infinityauth|consumeGoogleAuthCode');
    return typeof result?.code === 'string' ? result.code : '';
  } catch (error) {
    console.warn('Could not read the Android Google sign-in handoff:', error);
    return '';
  }
}

async function exchangeAndroidGoogleCode(): Promise<void> {
  if (!isAndroidApp) return;
  const received = await consumeAndroidGoogleCode();
  if (received) sessionStorage.setItem(ANDROID_HANDOFF_KEY, received);
  const code = sessionStorage.getItem(ANDROID_HANDOFF_KEY);
  if (!code) return;

  const response = await apiFetch('/api/auth/google/mobile-exchange', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
    credentials: 'include',
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Google sign-in handoff failed (${response.status})`);
  sessionStorage.removeItem(ANDROID_HANDOFF_KEY);
}

function renderLogin(message: string | undefined, onRetry: () => void): void {
  const base = getBase().replace(/\\/+$/, '');
  const loginUrl = isAndroidApp
    ? (base ? `${base}/api/auth/google/start?client=android` : undefined)
    : '/api/auth/google/start';
  const onLogin = isAndroidApp && loginUrl
    ? () => {
        void import('@tauri-apps/api/core').then(({ invoke }) =>
          invoke('plugin:infinityauth|openGoogleLogin', { url: loginUrl }),
        ).catch((error) => {
          console.error('Could not open Google sign-in in the system browser:', error);
        });
      }
    : undefined;

  root.render(
    <StrictMode>
      <ErrorBoundary>
        <GoogleLoginScreen
          message={message || (isAndroidApp && !base
            ? 'Connect this Ultron installation to your Infinity server first.'
            : undefined)}
          showLogin={Boolean(loginUrl)}
          loginUrl={loginUrl}
          onLogin={onLogin}
          onRetry={onRetry}
        />
      </ErrorBoundary>
    </StrictMode>,
  );
}

async function renderApplication(subject: string | null): Promise<void> {
  applyTheme();
  void initAnalytics();
  const [{ default: App }, { UltronPage }] = await Promise.all([
    import('./App'),
    import('./pages/UltronPage'),
  ]);

  root.render(
    <StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          {/* Android keeps its existing Ultron HUD; Jarvis chat remains web/desktop only. */}
          {isAndroidApp ? <UltronPage /> : <App />}
        </BrowserRouter>
      </ErrorBoundary>
    </StrictMode>,
  );
  appRendered = true;
  renderedSubject = subject;
}

async function bootstrap(): Promise<void> {
  await initApiBase();
  setActiveAssistant(isAndroidApp || window.location.pathname.startsWith('/ultron') ? 'ultron' : 'jarvis');

  // The standalone Android HUD has its own local/paired-PC setup. Do not block
  // that existing flow on a localhost API fallback when no Infinity server URL
  // has been configured on the phone.
  if (isAndroidApp && !getConfiguredApiBase()) {
    activateAccount(null);
    await renderApplication(null);
    return;
  }

  try {
    if (isAndroidApp) await exchangeAndroidGoogleCode();
    const response = await apiFetch('/api/auth/session', {
      credentials: 'include',
      cache: 'no-store',
    });

    if (response.ok) {
      const session = await response.json() as {
        enabled?: boolean;
        authenticated?: boolean;
        subject?: string | null;
      };
      if (session.enabled) {
        if (!session.authenticated || !session.subject) {
          activateAccount(null);
          renderLogin(undefined, () => { void bootstrap(); });
          return;
        }
        const nextSubject = session.subject;
        const changed = renderedSubject !== undefined && renderedSubject !== nextSubject;
        activateAccount(nextSubject);
        if (changed && appRendered) {
          window.location.reload();
          return;
        }
        await renderApplication(nextSubject);
        return;
      }
      activateAccount(null);
      await renderApplication(null);
      return;
    }

    if (response.status === 401) {
      activateAccount(null);
      renderLogin('Google sign-in is required to continue.', () => { void bootstrap(); });
      return;
    }
    throw new Error(`Authentication check failed (${response.status})`);
  } catch (error) {
    console.warn('Infinity account check failed:', error);
    if (isAndroidApp) {
      // The user's local Ultron mode remains available even when the hosted
      // Infinity server is down or temporarily unreachable.
      activateAccount(null);
      await renderApplication(null);
      return;
    }
    // Local desktop/dev deployments may not have the hosted Google service.
    activateAccount(null);
    await renderApplication(null);
  }
}

if (isAndroidApp) {
  window.addEventListener('focus', () => {
    if (getConfiguredApiBase()) void bootstrap();
  });
}

void bootstrap();
