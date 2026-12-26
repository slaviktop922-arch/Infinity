import type { AssistantId } from './assistant-profile';
import { getActiveAssistant } from './assistant-profile';

export type AnswerRating = 'helpful' | 'not_helpful';
export interface LearningFeedback {
  id: string;
  messageId: string;
  assistant: AssistantId;
  prompt: string;
  answer: string;
  rating: AnswerRating;
  correction?: string;
  createdAt: number;
}

const MAX_RECORDS = 1000;
const MAX_PROMPT = 4000;
const MAX_ANSWER = 12000;
const recordsKey = (assistant: AssistantId) => `infinity.learning.feedback.${assistant}`;
const enabledKey = (assistant: AssistantId) => `infinity.learning.enabled.${assistant}`;

export function isLearningEnabled(assistant: AssistantId = getActiveAssistant()): boolean {
  try { return localStorage.getItem(enabledKey(assistant)) !== 'false'; } catch { return true; }
}

export function setLearningEnabled(enabled: boolean, assistant: AssistantId = getActiveAssistant()): void {
  try { localStorage.setItem(enabledKey(assistant), String(enabled)); } catch {}
}

export function getLearningFeedback(assistant: AssistantId = getActiveAssistant()): LearningFeedback[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(recordsKey(assistant)) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is LearningFeedback =>
      item && item.assistant === assistant &&
      (item.rating === 'helpful' || item.rating === 'not_helpful') &&
      typeof item.messageId === 'string' &&
      typeof item.prompt === 'string' && typeof item.answer === 'string'
    );
  } catch { return []; }
}

export function getMessageRating(messageId: string, assistant: AssistantId = getActiveAssistant()): AnswerRating | null {
  return getLearningFeedback(assistant).find((item) => item.messageId === messageId)?.rating ?? null;
}

/** Store explicit user feedback locally, isolated by assistant profile. */
export function recordLearningFeedback(input: {
  messageId: string;
  prompt: string;
  answer: string;
  rating: AnswerRating;
  assistant?: AssistantId;
}): boolean {
  const assistant = input.assistant ?? getActiveAssistant();
  if (!isLearningEnabled(assistant)) return false;
  try {
    const current = getLearningFeedback(assistant).filter((item) => item.messageId !== input.messageId);
    current.push({
      id: `${assistant}:${input.messageId}`,
      messageId: input.messageId,
      assistant,
      prompt: input.prompt.slice(0, MAX_PROMPT),
      answer: input.answer.slice(0, MAX_ANSWER),
      rating: input.rating,
      createdAt: Date.now(),
    });
    localStorage.setItem(recordsKey(assistant), JSON.stringify(current.slice(-MAX_RECORDS)));
    return true;
  } catch { return false; }
}

export function clearLearningFeedback(assistant: AssistantId): void {
  try { localStorage.removeItem(recordsKey(assistant)); } catch {}
}

/** Store a user-written correction as a separate learning example for one assistant. */
export function recordLearningCorrection(input: { messageId: string; prompt: string; answer: string; correction: string; assistant?: AssistantId }): boolean {
  const assistant = input.assistant ?? getActiveAssistant();
  const correction = input.correction.trim().slice(0, 6000);
  if (!correction || !isLearningEnabled(assistant)) return false;
  try {
    const existing = getLearningFeedback(assistant).find((item) => item.messageId === input.messageId);
    const current = getLearningFeedback(assistant).filter((item) => item.messageId !== input.messageId);
    current.push({
      id: `${assistant}:${input.messageId}`,
      messageId: input.messageId,
      assistant,
      prompt: (input.prompt || existing?.prompt || '').slice(0, MAX_PROMPT),
      answer: (input.answer || existing?.answer || '').slice(0, MAX_ANSWER),
      rating: existing?.rating ?? 'not_helpful',
      correction,
      createdAt: existing?.createdAt ?? Date.now(),
    });
    localStorage.setItem(recordsKey(assistant), JSON.stringify(current.slice(-MAX_RECORDS)));
    return true;
  } catch { return false; }
}
