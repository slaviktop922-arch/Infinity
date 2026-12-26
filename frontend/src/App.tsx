import { useEffect, useState, useCallback, useRef, useLayoutEffect } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router';
import { Layout } from './components/Layout';
import { GoogleLoginScreen } from './components/GoogleLoginScreen';
import { ChatPage } from './pages/ChatPage';
import { DashboardPage } from './pages/DashboardPage';
import { SettingsPage } from './pages/SettingsPage';
import { GetStartedPage } from './pages/GetStartedPage';
import { AgentsPage } from './pages/AgentsPage';
import { DataSourcesPage } from './pages/DataSourcesPage';
import { LogsPage } from './pages/LogsPage';
import { UltronPage } from './pages/UltronPage';
import { CommandPalette } from './components/CommandPalette';
import { SetupScreen } from './components/SetupScreen';
import { Toaster } from './components/ui/sonner';
import { useAppStore } from './lib/store';
import { completeInitialAssistantChoice, getActiveAssistant, getAssistantModelPreference, hasCompletedAssistantChoice, setActiveAssistant, type AssistantId } from './lib/assistant-profile';
import { AssistantFirstRun } from './components/AssistantFirstRun';
import { AssistantLoading } from './components/AssistantLoading';
import { setActiveAccount } from './lib/account-storage';
import { startCrossDeviceSync } from './lib/sync';
import { apiFetch, fetchModels, fetchServerInfo, fetchSavings, signOutInfinity, submitSavings, isTauri } from './lib/api';
import { OptInModal } from './components/OptInModal';
import { UpdateChecker } from './components/Desktop/UpdateChecker';
import { AndroidUpdateChecker } from './components/AndroidUpdateChecker';
import { track, hashId } from './lib/analytics';
import { offerAnalyticsChoice } from './lib/analytics-invitation';
import { onPhone } from './lib/phone';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [assistantChoiceDone, setAssistantChoiceDone] = useState(hasCompletedAssistantChoice);
  const [loadingAssistant, setLoadingAssistant] = useState<AssistantId | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [authAuthenticated, setAuthAuthenticated] = useState(false);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshInfinityAuth = useCallback(async () => {
    try {
      const response = await apiFetch('/api/auth/session', {
        cache: 'no-store',
      });
      if (!response.ok) throw new Error(`Sign-in check failed (${response.status})`);
      const session = await response.json() as {
        enabled?: boolean;
        authenticated?: boolean;
        email?: string | null;
        subject?: string | null;
      };
      const required = session.enabled === true;
      const authenticated = required && session.authenticated === true && !!session.subject;
      if (authenticated && session.subject) {
        setActiveAccount(session.subject, session.email ?? null);
      } else if (required) {
        setActiveAccount(null);
      }
      setAuthRequired(required);
      setAuthAuthenticated(authenticated);
      setAuthEmail(authenticated ? session.email ?? null : null);
      setAuthError(null);
      setAuthReady(true);
    } catch (error) {
      // Fail closed if the hosted auth endpoint cannot be verified.
      setAuthRequired(true);
      setAuthAuthenticated(false);
      setAuthEmail(null);
      setAuthError(error instanceof Error ? error.message : 'Could not verify Infinity sign-in');
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    if (isTauri()) {
      setAuthReady(true);
      return;
    }
    void refreshInfinityAuth();
  }, [refreshInfinityAuth]);
  useLayoutEffect(() => {
    if (!hasCompletedAssistantChoice()) return;
    // Restore the last-used assistant on launch when the browser opens at '/'.
    if (location.pathname === '/' && getActiveAssistant() === 'ultron') {
      navigate('/ultron', { replace: true });
      return;
    }
    const assistant = location.pathname.startsWith('/ultron') ? 'ultron' : 'jarvis';
    setActiveAssistant(assistant);
    const preferredModel = getAssistantModelPreference(assistant);
    const app = useAppStore.getState();
    if (preferredModel) app.setSelectedModel(preferredModel);
    else if (app.models.length) {
      const fallback = app.settings.defaultModel && app.models.some((model) => model.id === app.settings.defaultModel)
        ? app.settings.defaultModel
        : app.models[0]?.id || '';
      app.setSelectedModel(fallback);
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (!assistantChoiceDone) return;
    if (location.pathname !== '/' && location.pathname !== '/ultron') {
      setLoadingAssistant(null);
      return;
    }
    const assistant: AssistantId = location.pathname === '/ultron' ? 'ultron' : 'jarvis';
    setLoadingAssistant(assistant);
    const timer = window.setTimeout(() => setLoadingAssistant(null), 1100);
    return () => window.clearTimeout(timer);
  }, [assistantChoiceDone, location.pathname]);
  useEffect(() => {
    if (!authReady || (authRequired && !authAuthenticated) || location.pathname.startsWith('/ultron')) return;
    let stop: (() => void) | undefined;
    void startCrossDeviceSync().then((cleanup) => { stop = cleanup; }).catch((error) => {
      console.warn('Infinity cross-device sync is unavailable:', error);
    });
    return () => stop?.();
  }, [authReady, authRequired, authAuthenticated, location.pathname]);
  const [setupDone, setSetupDone] = useState(!isTauri() || onPhone());
  const handleSetupReady = useCallback(() => {
    setSetupDone(true);
    // Only fire once per install — guard against setup screen re-appearing
    // on reinstalls or dev reloads.
    if (!localStorage.getItem('oj-setup-completed')) {
      localStorage.setItem('oj-setup-completed', '1');
      track('setup_completed', { preset: 'default' });
    }
  }, []);
  const prevModelRef = useRef<string>('');
  const setModels = useAppStore((s) => s.setModels);
  const setModelsLoading = useAppStore((s) => s.setModelsLoading);
  const selectedModel = useAppStore((s) => s.selectedModel);
  const setServerInfo = useAppStore((s) => s.setServerInfo);
  const setSavings = useAppStore((s) => s.setSavings);
  const settings = useAppStore((s) => s.settings);
  const commandPaletteOpen = useAppStore((s) => s.commandPaletteOpen);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const optInEnabled = useAppStore((s) => s.optInEnabled);
  const optInDisplayName = useAppStore((s) => s.optInDisplayName);
  const optInEmail = useAppStore((s) => s.optInEmail);
  const optInAnonId = useAppStore((s) => s.optInAnonId);
  const optInModalSeen = useAppStore((s) => s.optInModalSeen);
  const optInModalOpen = useAppStore((s) => s.optInModalOpen);
  const setOptInModalOpen = useAppStore((s) => s.setOptInModalOpen);
  const markOptInModalSeen = useAppStore((s) => s.markOptInModalSeen);
  const savings = useAppStore((s) => s.savings);

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    if (settings.theme === 'dark') root.classList.add('dark');
    else if (settings.theme === 'light') root.classList.add('light');
  }, [settings.theme]);

  // Sync overlay conversations into the main app
  const importOverlay = useAppStore((s) => s.importOverlayConversation);
  useEffect(() => {
    if (!isTauri()) return;
    importOverlay();
    const interval = setInterval(importOverlay, 5000);
    return () => clearInterval(interval);
  }, [importOverlay]);

  // Wait for desktop setup so a startup request cannot clear the models
  // SetupScreen loaded before handing off to chat.
  useEffect(() => {
    if (!setupDone) return;
    let cancelled = false;
    setModelsLoading(true);
    fetchModels()
      .then((m) => {
        if (!cancelled) setModels(m);
      })
      // Preserve models already loaded by setup if this refresh fails.
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setModelsLoading(false);
      });
    return () => { cancelled = true; };
  }, [setupDone, setModels, setModelsLoading]);

  // Fetch server info
  useEffect(() => {
    if (!setupDone) return;
    fetchServerInfo().then(setServerInfo).catch(() => {});
  }, [setupDone, setServerInfo]);

  // Poll savings and optionally share to Supabase
  useEffect(() => {
    const refresh = () =>
      fetchSavings()
        .then((data) => {
          setSavings(data);
          if (optInEnabled && optInDisplayName && data) {
            const claudeEntry = data.per_provider.find(
              (p) => p.provider === 'claude-fable-5',
            );
            const dollarSavings = claudeEntry ? claudeEntry.total_cost : 0;
            const energySaved = data.per_provider.reduce(
              (sum, p) => sum + (p.energy_wh || 0),
              0,
            );
            const flopsSaved = data.per_provider.reduce(
              (sum, p) => sum + (p.flops || 0),
              0,
            );
            submitSavings({
              anon_id: optInAnonId,
              display_name: optInDisplayName,
              email: optInEmail,
              total_calls: data.total_calls,
              total_tokens: data.total_tokens,
              dollar_savings: dollarSavings,
              energy_wh_saved: energySaved,
              flops_saved: flopsSaved,
              token_counting_version: data.token_counting_version ?? 1,
            });
          }
        })
        .catch(() => {});
    refresh();
    const interval = setInterval(refresh, 30000);
    return () => clearInterval(interval);
  }, [optInEnabled, optInDisplayName, optInEmail, optInAnonId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Wait for desktop setup before fetching identity or marking the dialog seen.
  useEffect(() => offerAnalyticsChoice({
    ready: setupDone,
    sharingModalSeen: optInModalSeen,
    open: () => setOptInModalOpen(true),
    markSharingModalSeen: markOptInModalSeen,
  }), [setupDone, optInModalSeen, setOptInModalOpen, markOptInModalSeen]);

  // Fire model_changed when the user switches models. First mount is
  // not a "change" — only emit when both prev and current are real and
  // differ.
  useEffect(() => {
    const prev = prevModelRef.current;
    const curr = selectedModel || '';
    prevModelRef.current = curr;
    if (!prev || !curr || prev === curr) return;
    void (async () => {
      const [fromHash, toHash] = await Promise.all([
        hashId(prev),
        hashId(curr),
      ]);
      track('model_changed', {
        from_model_hash: fromHash,
        to_model_hash: toHash,
      });
    })();
  }, [selectedModel]);

  // app_opened — one-shot per app launch, fires after analytics has had
  // a chance to initialize. platform + version are super-properties
  // registered in analytics.ts initAnalytics, so no per-call props needed.
  useEffect(() => {
    const t = setTimeout(() => {
      track('app_opened', {});
    }, 500);
    return () => clearTimeout(t);
  }, []);

  const toggleSystemPanel = useAppStore((s) => s.toggleSystemPanel);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'i') {
        e.preventDefault();
        toggleSystemPanel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen, toggleSystemPanel]);


  if (!authReady) {
    return <GoogleLoginScreen message="Checking Infinity account…" onRetry={() => void refreshInfinityAuth()} />;
  }
  if (authRequired && !authAuthenticated) {
    return (
      <GoogleLoginScreen
        message={authError ?? undefined}
        showLogin={!authError}
        onRetry={() => void refreshInfinityAuth()}
      />
    );
  }

  if (!setupDone) {
    return <SetupScreen onReady={handleSetupReady} />;
  }

  if (!assistantChoiceDone) {
    return (
      <AssistantFirstRun
        onChoose={(assistant: AssistantId) => {
          completeInitialAssistantChoice(assistant);
          setAssistantChoiceDone(true);
          navigate(assistant === 'ultron' ? '/ultron' : '/', { replace: true });
        }}
      />
    );
  }

  return (
    <>
      {onPhone() ? <AndroidUpdateChecker /> : <UpdateChecker />}
      {loadingAssistant && <AssistantLoading assistant={loadingAssistant} />}
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<ChatPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="get-started" element={<GetStartedPage />} />
          <Route path="data-sources" element={<DataSourcesPage />} />
          <Route path="agents" element={<AgentsPage />} />
          <Route path="logs" element={<LogsPage />} />
        </Route>
        {/* Full-screen, outside the sidebar layout. */}
        <Route path="ultron" element={<UltronPage />} />
      </Routes>
      {authRequired && authAuthenticated && (
        <div
          className="fixed right-3 top-3 z-[100] flex max-w-[calc(100vw-24px)] items-center gap-2 rounded-xl px-3 py-2 text-xs shadow-lg"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
        >
          <span className="max-w-[42vw] truncate">{authEmail ?? 'Infinity account'}</span>
          <button
            type="button"
            className="rounded-lg px-2 py-1 font-medium"
            style={{ background: 'var(--color-bg-tertiary)' }}
            onClick={() => {
              void signOutInfinity().then(() => {
                setAuthAuthenticated(false);
                setAuthEmail(null);
              }).catch((error) => {
                setAuthError(error instanceof Error ? error.message : 'Sign-out failed');
              });
            }}
          >
            Sign out
          </button>
        </div>
      )}
      <Toaster position="bottom-right" />
      {commandPaletteOpen && <CommandPalette />}
      {optInModalOpen && (
        <OptInModal onClose={() => setOptInModalOpen(false)} />
      )}
    </>
  );
}
