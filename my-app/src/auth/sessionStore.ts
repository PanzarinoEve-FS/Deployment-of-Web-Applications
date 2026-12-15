import * as SecureStore from 'expo-secure-store';

/** The same name the CRUD app keeps the login under in the browser. */
const KEY = 'color-pallettes-session';

// On a phone the login is kept in secure storage: the Keychain on an iPhone,
// and the Keystore on Android. The token can't be read by other apps there.
// The web has its own copy of this file, sessionStore.web.ts.

/** The saved login, as JSON text, or null when there isn't one. */
export async function loadSession(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY);
  } catch {
    return null;
  }
}

export async function saveSession(text: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, text);
  } catch {
    // Not saved, so the next time the app opens, you log in again.
  }
}

export async function clearSession(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(KEY);
  } catch {
    // Nothing was saved.
  }
}
