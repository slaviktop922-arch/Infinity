// Must stay the first import: fills in crypto.randomUUID before any module uses it.
import './lib/polyfills';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoogleLoginScreen } from './components/GoogleLoginScreen';
import App from './App';
import { UltronPage } from './pages/UltronPage';
import { accountStorageKey, setActiveAccount } from './lib/account-storage';
import { setActiveAssistant } from './lib/assistant-profile';
import { apiFetch, getApiKey, getBase, initApiBase, isTauri } from './lib/api';
import { onPhone } from './lib/phone';
import { initAnalytics } from './lib/analytics';
import './index.css';

const root = createRoot(document.getElementById('root')!);
const isAndroidApp = isTauri() && onPhone();
const ANDROID_HANDOFF_KEY = 'infinity-google-handoff';

function applyTheme() {
  try {
    const raw = localStorage.getItem(accountStorageKey('openjarvis-settings'));
    const settings = raw ? JSON.parse(raw) : {};
    const theme = settings.theme || (isAndroidApp ? 'dark' : 'system');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else if (theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
  } catch { /* use system default */ }
}

function activateAccount(subject: string | null): void {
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
  if (!response.ok) {
    throw new Error(`Google sign-in handoff failed (${response.status})`);
  }
  sessionStorage.removeItem(ANDROID_HANDOFF_KEY);
}

function renderLogin(message: string | undefined, onRetry: () => void): void {
  const base = getBase().replace(/\\/+$/, '');
  const loginUrl = isAndroidApp
    ? (base ? `${base}/api/auth/google/start?client=android` : undefined)
    : '/api/auth/google/start';
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <GoogleLoginScreen
          message={message || (isAndroidApp && !base
            ? 'Connect this Ultron installation to your Infinity server first.'
            : undefined)}
          showLogin={Boolean(loginUrl)}
          loginUrl={loginUrl}
          onRetry={onRetry}
        />
      </ErrorBoundary>
    </StrictMode>,
  );
}

async function bootstrap(): Promise<void> {
  await initApiBase();
  setActiveAssistant(isAndroidApp || window.location.pathname.startsWith('/ultron') ? 'ultron' : 'jarvis');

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
        email?: string | null;
        subject?: string | null;
      };
      if (session.enabled) {
        if (!session.authenticated || !session.subject) {
          activateAccount(null);
          renderLogin(undefined, () => { void bootstrap(); });
          return;
        }
        activateAccount(session.subject);
      } else {
        activateAccount(null);
      }
    } else if (response.status === 401) {
      renderLogin('Google sign-in is required to continue.', () => { void bootstrap(); });
      return;
    } else {
      activateAccount(null);
    }
  } catch (error) {
    // Local desktop/phone installations can run without the hosted multi-user
    // service. Do not block the existing Ultron HUD when no remote server is set.
    console.warn('Infinity account check failed; continuing in local mode:', error);
    if (isAndroidApp && getBase()) {
      renderLogin('Could not verify the Google session. Check the server connection and retry.', () => {
        void bootstrap();
      });
      return;
    }
    activateAccount(null);
  }

  applyTheme();
  void initAnalytics();

  root.render(
    <StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          {/* Android keeps the existing Ultron HUD; Jarvis chat remains desktop/web only. */}
          {isAndroidApp ? <UltronPage /> : <App />}
        </BrowserRouter>
      </ErrorBoundary>
    </StrictMode>,
  );
}

if (isAndroidApp) {
  window.addEventListener('focus', () => {
    void bootstrap();
  });
}

void bootstrap();
