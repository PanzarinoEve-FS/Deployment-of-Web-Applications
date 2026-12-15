/** The same name the CRUD app keeps the login under in the browser. */
const KEY = 'color-pallettes-session';

// The web keeps the login in localStorage, like the CRUD app.
// (A phone uses secure storage instead. See sessionStore.ts.)
// A browser can turn localStorage off, so every use is wrapped in try.

/** The saved login, as JSON text, or null when there isn't one. */
export async function loadSession(): Promise<string | null> {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export async function saveSession(text: string): Promise<void> {
  try {
    window.localStorage.setItem(KEY, text);
  } catch {
    // Not saved, so the next visit starts logged out.
  }
}

export async function clearSession(): Promise<void> {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing was saved.
  }
}
