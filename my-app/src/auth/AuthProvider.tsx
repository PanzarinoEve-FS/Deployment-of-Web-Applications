import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { clearSession, loadSession, saveSession } from '@/auth/sessionStore';
import { useChanges } from '@/hooks/useChanges';
import { asObject } from '@/utils/format';
import { sendJson, setAuthToken, type JsonResult } from '@/utils/request';

/** A user from the API. The password never comes back. */
export type User = {
  id: number;
  fname: string;
  lname: string;
  email: string;
  username: string;
  created_at?: string;
  updated_at?: string;
};

/**
 * - checking: a saved login was found, and the API is being asked if it still works.
 * - authenticated: logged in.
 * - guest: not logged in.
 */
export type AuthStatus = 'checking' | 'authenticated' | 'guest';

/** The fields a new account needs. */
export type NewAccount = Pick<User, 'fname' | 'lname' | 'email' | 'username'> & { password: string };

/** The fields a profile change can send. Only the ones that changed are sent. */
export type ProfileChanges = Partial<NewAccount>;

/** What creating an account did. */
export type RegisterResult = {
  /** The API's answer: from POST /users, or from the login after it. */
  result: JsonResult;
  /**
   * True when the account was made, but the login after it didn't work (like a dropped connection).
   * Log in says so, since sending the form again would only say the username is taken.
   */
  logInNext: boolean;
};

type AuthValue = {
  status: AuthStatus;
  user: User | null;
  token: string | null;
  /** A message for the Log in screen, like "Your login has expired. Log in again." */
  notice: string | null;
  /** POST /auth/login. Logs in when it works. */
  login: (username: string, password: string) => Promise<JsonResult>;
  /** POST /users, then logs in as the new account. */
  register: (account: NewAccount) => Promise<RegisterResult>;
  /** PUT /users/<id> with just the fields that changed. */
  updateProfile: (changes: ProfileChanges) => Promise<JsonResult>;
  /** DELETE /users/<id>, then logs out. */
  deleteAccount: () => Promise<JsonResult>;
  /** Forgets the login. The notice shows on the Log in screen. */
  logout: (notice?: string) => void;
  clearNotice: () => void;
};

/** The CRUD app's messages for a login that ends by itself. */
export const EXPIRED = 'Your login has expired. Log in again.';
export const DELETED = 'Your account was deleted.';
/** For an account that was made, when the login after it didn't work. */
export const CREATED = 'Your account was created. Log in to continue.';

/** A user object, with a number id and a username, like the API sends. */
function isUser(value: unknown): value is User {
  const user = asObject(value);
  return user !== null && typeof user.id === 'number' && typeof user.username === 'string';
}

/**
 * When the token runs out, in milliseconds, or null if that can't be read.
 * A token (a JWT) is three parts with dots between. The middle one is JSON, with exp in seconds.
 */
export function tokenExpiresAt(token: string): number | null {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = part + '==='.slice((part.length + 3) % 4);
    const exp = JSON.parse(atob(padded)).exp;
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}

type State = { status: AuthStatus; user: User | null; token: string | null; notice: string | null };

const AuthContext = createContext<AuthValue | null>(null);

/**
 * Keeps track of who's logged in, like the CRUD app's AuthProvider.
 * - Logging in saves the token, so the app stays logged in after it's closed.
 * - When the app opens, a saved login is checked with GET /auth/me.
 * - The login ends by itself when the token runs out (2 hours on the API).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'checking', user: null, token: null, notice: null });
  // A new, changed or deleted account changes the Users list, so the lists load again.
  const { changed } = useChanges();

  const logout = useCallback((notice?: string) => {
    setAuthToken(null);
    void clearSession();
    setState({ status: 'guest', user: null, token: null, notice: notice ?? null });
  }, []);

  // Logged in: remember the token, and send it with every request from now on.
  const startSession = useCallback((token: string, user: User) => {
    setAuthToken(token);
    void saveSession(JSON.stringify({ token, user }));
    setState({ status: 'authenticated', user, token, notice: null });
  }, []);

  // When the app opens: is there a saved login, and does it still work?
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const saved = asObject(JSON.parse((await loadSession()) ?? 'null'));
      const token = typeof saved?.token === 'string' ? saved.token : null;
      const user = isUser(saved?.user) ? saved.user : null;
      if (cancelled) return;

      if (!token || !user) {
        if (saved) void clearSession();
        setState({ status: 'guest', user: null, token: null, notice: null });
        return;
      }
      const expiresAt = tokenExpiresAt(token);
      if (expiresAt !== null && expiresAt <= Date.now()) {
        logout(EXPIRED);
        return;
      }

      // Ask the API who this token belongs to. Until it answers, the status is "checking".
      setAuthToken(token);
      setState({ status: 'checking', user, token, notice: null });
      try {
        const answer = await sendJson('GET', 'auth/me');
        const fresh = answer.answer?.data;
        if (cancelled) return;
        if (answer.status === 401) logout(EXPIRED);
        // It worked: the API sent the user as they are now.
        else if (answer.ok && isUser(fresh)) startSession(token, fresh);
        // The API is down or slow: stay logged in with the saved user.
        else setState({ status: 'authenticated', user, token, notice: null });
      } catch {
        if (!cancelled) setState({ status: 'authenticated', user, token, notice: null });
      }
    })().catch(() => {
      // The saved login wasn't JSON.
      if (!cancelled) logout();
    });

    return () => {
      cancelled = true;
    };
  }, [logout, startSession]);

  // Logs out when the token runs out, even if nothing is pressed.
  useEffect(() => {
    if (!state.token) return;
    const expiresAt = tokenExpiresAt(state.token);
    if (expiresAt === null) return;
    const wait = expiresAt - Date.now();
    // setTimeout can't wait more than about 24 days.
    if (wait > 2 ** 31 - 1) return;
    const timer = setTimeout(() => logout(EXPIRED), Math.max(wait, 0));
    return () => clearTimeout(timer);
  }, [state.token, logout]);

  const login = useCallback(
    async (username: string, password: string) => {
      const result = await sendJson('POST', 'auth/login', { username: username.trim(), password });
      const token = result.answer?.token;
      const user = result.answer?.data;
      if (result.ok && typeof token === 'string' && isUser(user)) startSession(token, user);
      return result;
    },
    [startSession],
  );

  const register = useCallback(
    async (account: NewAccount): Promise<RegisterResult> => {
      const created = await sendJson('POST', 'users', account);
      if (!created.ok) return { result: created, logInNext: false };
      changed();
      // The API doesn't send a token for a new account, so it logs in next, like the CRUD app.
      try {
        const loggedIn = await login(account.username, account.password);
        if (loggedIn.ok) return { result: loggedIn, logInNext: false };
      } catch {
        // Like a dropped connection. The account is there anyway, so it's the same as below.
      }
      setState(current => ({ ...current, notice: CREATED }));
      return { result: created, logInNext: true };
    },
    [login, changed],
  );

  const { user } = state;

  const updateProfile = useCallback(
    async (changes: ProfileChanges) => {
      if (!user) throw new Error('Log in to change your profile.');
      const result = await sendJson('PUT', `users/${user.id}`, changes);
      const updated = result.answer?.data;
      if (result.ok) changed();
      if (result.ok && isUser(updated) && state.token) {
        void saveSession(JSON.stringify({ token: state.token, user: updated }));
        setState(current => ({ ...current, user: updated }));
      } else if (result.status === 401) {
        logout(EXPIRED);
      }
      return result;
    },
    [user, state.token, logout, changed],
  );

  const deleteAccount = useCallback(async () => {
    if (!user) throw new Error('Log in to delete your account.');
    const result = await sendJson('DELETE', `users/${user.id}`);
    if (result.ok) {
      changed();
      logout(DELETED);
    } else if (result.status === 401) logout(EXPIRED);
    return result;
  }, [user, logout, changed]);

  const clearNotice = useCallback(() => setState(current => ({ ...current, notice: null })), []);

  const value = useMemo(
    () => ({ ...state, login, register, updateProfile, deleteAccount, logout, clearNotice }),
    [state, login, register, updateProfile, deleteAccount, logout, clearNotice],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

/** Who's logged in, and the actions that log in and out. */
export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth needs an AuthProvider around the app');
  return value;
}
