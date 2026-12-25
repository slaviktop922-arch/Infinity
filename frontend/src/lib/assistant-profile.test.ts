import { afterEach, expect, it, vi } from 'vitest';
import { getActiveAssistant, setActiveAssistant } from './assistant-profile';

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, value); },
};

afterEach(() => {
  values.clear();
  vi.unstubAllGlobals();
});

it('defaults to Jarvis and persists the selected assistant', () => {
  vi.stubGlobal('localStorage', storage);
  expect(getActiveAssistant()).toBe('jarvis');
  setActiveAssistant('ultron');
  expect(getActiveAssistant()).toBe('ultron');
  setActiveAssistant('jarvis');
  expect(getActiveAssistant()).toBe('jarvis');
});

it('falls back to Jarvis for unknown stored values', () => {
  vi.stubGlobal('localStorage', storage);
  storage.setItem('infinity.activeAssistant', 'unknown');
  expect(getActiveAssistant()).toBe('jarvis');
});
