import { afterEach, expect, it, vi } from 'vitest';
import { completeInitialAssistantChoice, getActiveAssistant, getAssistantModelEffort, getAssistantModelPreference, hasCompletedAssistantChoice, setActiveAssistant, setAssistantModelEffort, setAssistantModelPreference } from './assistant-profile';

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

it('asks for the initial assistant only once and remembers the choice', () => {
  vi.stubGlobal('localStorage', storage);
  expect(hasCompletedAssistantChoice()).toBe(false);
  completeInitialAssistantChoice('ultron');
  expect(hasCompletedAssistantChoice()).toBe(true);
  expect(getActiveAssistant()).toBe('ultron');
});

it('stores model and effort independently for Jarvis and Ultron', () => {
  vi.stubGlobal('localStorage', storage);
  setAssistantModelPreference('jarvis', 'claude-sonnet-5-6');
  setAssistantModelPreference('ultron', 'claude-opus-5-6');
  setAssistantModelEffort('jarvis', 'low');
  setAssistantModelEffort('ultron', 'high');
  setAssistantModelEffort('jarvis', 'xhigh');
  expect(getAssistantModelPreference('jarvis')).toBe('claude-sonnet-5-6');
  expect(getAssistantModelPreference('ultron')).toBe('claude-opus-5-6');
  expect(getAssistantModelEffort('jarvis')).toBe('low');
  expect(getAssistantModelEffort('ultron')).toBe('high');
  expect(getAssistantModelEffort('jarvis')).toBe('xhigh');
});
