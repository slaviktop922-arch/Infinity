export type AssistantId = 'jarvis' | 'ultron';

const ACTIVE_ASSISTANT_KEY = 'infinity.activeAssistant';

/** Read the active assistant, defaulting safely to Jarvis. */
export function getActiveAssistant(): AssistantId {
  if (typeof localStorage === 'undefined') return 'jarvis';
  const value = localStorage.getItem(ACTIVE_ASSISTANT_KEY);
  return value === 'ultron' ? 'ultron' : 'jarvis';
}

/** Persist the selected assistant without changing either assistant's history. */
export function setActiveAssistant(assistant: AssistantId): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(ACTIVE_ASSISTANT_KEY, assistant);
}
