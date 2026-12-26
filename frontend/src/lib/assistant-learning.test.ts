import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLearningFeedback, isLearningEnabled, recordLearningCorrection, recordLearningFeedback, setLearningEnabled } from './assistant-learning';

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

describe('per-assistant learning feedback', () => {
  it('keeps Jarvis and Ultron feedback isolated', () => {
    vi.stubGlobal('localStorage', storage);
    recordLearningFeedback({ messageId: 'j1', prompt: 'question', answer: 'answer', rating: 'helpful', assistant: 'jarvis' });
    recordLearningFeedback({ messageId: 'u1', prompt: 'question', answer: 'answer', rating: 'not_helpful', assistant: 'ultron' });
    expect(getLearningFeedback('jarvis').map((item) => item.messageId)).toEqual(['j1']);
    expect(getLearningFeedback('ultron').map((item) => item.messageId)).toEqual(['u1']);
  });

  it('updates an existing rating instead of duplicating it', () => {
    vi.stubGlobal('localStorage', storage);
    recordLearningFeedback({ messageId: 'm1', prompt: 'q', answer: 'a', rating: 'helpful', assistant: 'jarvis' });
    recordLearningFeedback({ messageId: 'm1', prompt: 'q', answer: 'a', rating: 'not_helpful', assistant: 'jarvis' });
    expect(getLearningFeedback('jarvis')).toHaveLength(1);
    expect(getLearningFeedback('jarvis')[0].rating).toBe('not_helpful');
  });

  it('respects the independent learning toggle', () => {
    vi.stubGlobal('localStorage', storage);
    setLearningEnabled(false, 'ultron');
    expect(isLearningEnabled('ultron')).toBe(false);
    expect(isLearningEnabled('jarvis')).toBe(true);
    expect(recordLearningFeedback({ messageId: 'm2', prompt: '', answer: 'a', rating: 'helpful', assistant: 'ultron' })).toBe(false);
  });
  it('stores written corrections separately for the selected assistant', () => {
    vi.stubGlobal('localStorage', storage);
    expect(recordLearningCorrection({ messageId: 'u2', prompt: 'q', answer: 'wrong', correction: '  right answer  ', assistant: 'ultron' })).toBe(true);
    expect(getLearningFeedback('ultron')[0].correction).toBe('right answer');
    expect(getLearningFeedback('jarvis')).toHaveLength(0);
  });

});
