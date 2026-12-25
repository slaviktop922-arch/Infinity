export const ACTIVE_ACCOUNT_KEY = 'openjarvis-active-account';
export const ACTIVE_ACCOUNT_EMAIL_KEY = 'openjarvis-active-account-email';

export function setActiveAccount(subject: string | null, email?: string | null): void {
  if (typeof localStorage === 'undefined') return;
  if (subject) {
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, subject);
    if (email) localStorage.setItem(ACTIVE_ACCOUNT_EMAIL_KEY, email);
  } else {
    localStorage.removeItem(ACTIVE_ACCOUNT_KEY);
    localStorage.removeItem(ACTIVE_ACCOUNT_EMAIL_KEY);
  }
}

export function getActiveAccountEmail(): string | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(ACTIVE_ACCOUNT_EMAIL_KEY);
}

export function accountStorageKey(key: string): string {
  if (typeof localStorage === 'undefined') return key;
  const subject = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
  return subject ? `${key}:account:${encodeURIComponent(subject)}` : key;
}
