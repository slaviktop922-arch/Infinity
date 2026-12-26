import { useCallback, useEffect, useState } from 'react';
import { Channel, invoke } from '@tauri-apps/api/core';
import { onPhone } from '../lib/phone';

type ReleaseInfo = {
  version: string;
  versionCode: number;
  notes: string;
  apk_url: string;
  sha256: string;
  published_at?: string;
};

const AUTO_UPDATE_KEY = 'infinity.android.auto-update';
const LAST_VERSION_KEY = 'infinity.android.last-installed-version';
const LAST_UPDATED_KEY = 'infinity.android.last-updated-at';

export function isAndroidAutoUpdateEnabled(): boolean {
  try { return localStorage.getItem(AUTO_UPDATE_KEY) !== 'false'; } catch { return true; }
}

export function setAndroidAutoUpdateEnabled(enabled: boolean): void {
  try { localStorage.setItem(AUTO_UPDATE_KEY, String(enabled)); } catch { /* storage may be unavailable */ }
  window.dispatchEvent(new Event('infinity-android-auto-update-changed'));
}


type UpdateState = 'checking' | 'idle' | 'available' | 'downloading' | 'downloaded' | 'error';

const MANIFEST_URL = 'https://raw.githubusercontent.com/slaviktop922-arch/Infinity/android-updates/latest.json';
const CHECK_INTERVAL_MS = 30 * 60 * 1000;

function compareVersions(a: string, b: string): number {
  const left = a.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const right = b.split('.').map((part) => Number.parseInt(part, 10) || 0);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const delta = (left[i] ?? 0) - (right[i] ?? 0);
    if (delta !== 0) return delta;
  }
  return 0;
}

export function AndroidUpdateChecker() {
  const [state, setState] = useState<UpdateState>('checking');
  const [currentVersion, setCurrentVersion] = useState('');
  const [release, setRelease] = useState<ReleaseInfo | null>(null);
  const [dismissedVersion, setDismissedVersion] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');

  const checkForUpdate = useCallback(async () => {
    if (state === 'downloading' || state === 'downloaded') return;
    if (!onPhone()) {
      setState('idle');
      return;
    }
    try {
      const installed = await invoke<{ versionName: string }>('plugin:infinityupdates|version');
      setCurrentVersion(installed.versionName);
      try {
        const previousVersion = localStorage.getItem(LAST_VERSION_KEY);
        if (previousVersion && previousVersion !== installed.versionName) {
          localStorage.setItem(LAST_UPDATED_KEY, new Date().toISOString());
        }
        localStorage.setItem(LAST_VERSION_KEY, installed.versionName);
      } catch { /* keep update checking available without storage */ }
      const manifestResponse = await fetch(`${MANIFEST_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!manifestResponse.ok) {
        if (manifestResponse.status === 404) {
          setRelease(null);
          setState('idle');
          return;
        }
        throw new Error(`Update server returned ${manifestResponse.status}`);
      }
      const manifest = await manifestResponse.json() as ReleaseInfo;
      if (compareVersions(manifest.version, installed.versionName) > 0) {
        setRelease(manifest);
        if (manifest.version === dismissedVersion) {
          setState('idle');
        } else if (isAndroidAutoUpdateEnabled()) {
          setState('downloading');
          setProgress(0);
          const channel = new Channel<{ progress: number }>();
          channel.onmessage = (event) => setProgress(Math.max(0, Math.min(100, event.progress)));
          try {
            await invoke('plugin:infinityupdates|download', {
              url: manifest.apk_url,
              sha256: manifest.sha256,
              onProgress: channel,
            });
            setProgress(100);
            setState('downloaded');
            setMessage('Обновление загружено автоматически. Подтверди установку.');
          } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Не удалось автоматически скачать обновление');
            setState('error');
          }
        } else {
          setState('available');
        }
      } else {
        setRelease(null);
        setState('idle');
      }
    } catch (error) {
      console.warn('Infinity Android update check failed:', error);
      setState((previous) => previous === 'available' ? previous : 'idle');
    }
  }, [state, dismissedVersion]);

  useEffect(() => {
    if (!onPhone()) return;
    void checkForUpdate();
    const timer = window.setInterval(() => void checkForUpdate(), CHECK_INTERVAL_MS);
    const onFocus = () => void checkForUpdate();
    window.addEventListener('focus', onFocus);
    window.addEventListener('infinity-android-auto-update-changed', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('infinity-android-auto-update-changed', onFocus);
    };
  }, [checkForUpdate]);

  const download = useCallback(async () => {
    if (!release) return;
    setState('downloading');
    setProgress(0);
    setMessage('');
    const onProgress = new Channel<{ progress: number }>();
    onProgress.onmessage = (event) => setProgress(Math.max(0, Math.min(100, event.progress)));
    try {
      await invoke('plugin:infinityupdates|download', {
        url: release.apk_url,
        sha256: release.sha256,
        onProgress,
      });
      setProgress(100);
      setState('downloaded');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось скачать обновление');
      setState('error');
    }
  }, [release]);

  const install = useCallback(async () => {
    try {
      await invoke('plugin:infinityupdates|install');
      setMessage('Android открыл установщик. Подтверди установку обновления.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось открыть установщик Android');
    }
  }, []);

  if (!onPhone() || state === 'checking' || state === 'idle') return null;

  return (
    <div className="fixed inset-x-3 top-3 z-[200] mx-auto max-w-xl rounded-2xl border p-4 shadow-2xl"
      style={{ background: 'var(--color-surface, #171923)', borderColor: 'var(--color-border, #3b4050)', color: 'var(--color-text, #f4f4f5)' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold">Обновление Infinity</div>
          <div className="mt-1 text-xs opacity-70">
            {state === 'available' && `Доступна версия ${release?.version} · сейчас ${currentVersion}`}
            {state === 'downloading' && `Загрузка версии ${release?.version} — ${progress}%`}
            {state === 'downloaded' && `Версия ${release?.version} скачана`}
            {state === 'error' && (message || 'Ошибка обновления')}
          </div>
        </div>
        <button type="button" onClick={() => { setDismissedVersion(release?.version ?? ''); setState('idle'); }} aria-label="Закрыть"
          className="rounded-lg px-2 py-1 text-sm opacity-70">✕</button>
      </div>

      {state === 'available' && release && (
        <>
          <button type="button" className="mt-3 text-xs font-medium underline underline-offset-4"
            onClick={() => setShowNotes((value) => !value)}>
            {showNotes ? 'Скрыть изменения' : 'Что нового?'}
          </button>
          {showNotes && (
            <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-xl p-3 text-xs"
              style={{ background: 'var(--color-bg-tertiary, #252938)' }}>
              {release.notes || 'Список изменений не опубликован.'}
            </pre>
          )}
          <button type="button" onClick={() => void download()}
            className="mt-3 w-full rounded-xl px-4 py-3 text-sm font-semibold"
            style={{ background: '#7c9cff', color: '#101522' }}>
            Скачать обновление
          </button>
        </>
      )}

      {state === 'downloading' && (
        <div className="mt-3 h-2 overflow-hidden rounded-full" style={{ background: 'var(--color-bg-tertiary, #252938)' }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, background: '#7c9cff' }} />
        </div>
      )}

      {state === 'downloaded' && (
        <button type="button" onClick={() => void install()}
          className="mt-3 w-full rounded-xl px-4 py-3 text-sm font-semibold"
          style={{ background: '#7c9cff', color: '#101522' }}>
          Установить обновление
        </button>
      )}

      {message && <p className="mt-2 text-xs opacity-80">{message}</p>}
    </div>
  );
}
