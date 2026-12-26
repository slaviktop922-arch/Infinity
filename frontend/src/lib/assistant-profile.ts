export type AssistantId = 'jarvis' | 'ultron';
export type ModelEffort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';

const ACTIVE_ASSISTANT_KEY = 'infinity.activeAssistant';
const INITIAL_ASSISTANT_CHOICE_KEY = 'infinity.initialAssistantChosen';

const modelKey = (assistant: AssistantId) => `infinity.model.${assistant}`;
const effortKey = (assistant: AssistantId) => `infinity.modelEffort.${assistant}`;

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

/** The initial assistant choice is a one-time onboarding step, not a recurring prompt. */
export function hasCompletedAssistantChoice(): boolean {
  if (typeof localStorage === 'undefined') return true;
  return localStorage.getItem(INITIAL_ASSISTANT_CHOICE_KEY) === 'true';
}

export function completeInitialAssistantChoice(assistant: AssistantId): void {
  if (typeof localStorage === 'undefined') return;
  setActiveAssistant(assistant);
  localStorage.setItem(INITIAL_ASSISTANT_CHOICE_KEY, 'true');
}

export function getAssistantModelPreference(assistant: AssistantId): string {
  if (typeof localStorage === 'undefined') return '';
  return localStorage.getItem(modelKey(assistant)) || '';
}

export function setAssistantModelPreference(assistant: AssistantId, model: string): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(modelKey(assistant), model);
}

const isModelEffort = (value: string | null): value is ModelEffort =>
  value === 'low' || value === 'medium' || value === 'high' || value === 'xhigh' || value === 'max';

export function getAssistantModelEffort(assistant: AssistantId): ModelEffort {
  if (typeof localStorage === 'undefined') return 'medium';
  const value = localStorage.getItem(effortKey(assistant));
  return isModelEffort(value) ? value : 'medium';
}

export function setAssistantModelEffort(assistant: AssistantId, effort: ModelEffort): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(effortKey(assistant), effort);
}
