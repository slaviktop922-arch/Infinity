import { afterEach, expect, it, vi } from 'vitest';
import { ACTIVE_ACCOUNT_KEY, accountStorageKey, setActiveAccount } from './account-storage';

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, value); },
  removeItem: (key: string) => { values.delete(key); },
};

afterEach(() => {
  values.clear();
  vi.unstubAllGlobals();
});

it('keeps anonymous device storage backward-compatible', () => {
  vi.stubGlobal('localStorage', storage);
  expect(accountStorageKey('openjarvis-settings')).toBe('openjarvis-settings');
});

it('namespaces persisted data by verified account subject', () => {
  vi.stubGlobal('localStorage', storage);
  setActiveAccount('google-subject-a');
  const accountAKey = accountStorageKey('openjarvis-conversations');
  expect(accountAKey).toContain(encodeURIComponent('google-subject-a'));

  setActiveAccount('google-subject-b');
  const accountBKey = accountStorageKey('openjarvis-conversations');
  expect(accountBKey).not.toBe(accountAKey);

  setActiveAccount(null);
  expect(storage.getItem(ACTIVE_ACCOUNT_KEY)).toBeNull();
  expect(accountStorageKey('openjarvis-conversations')).toBe('openjarvis-conversations');
});
