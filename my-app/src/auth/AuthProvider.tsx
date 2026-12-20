import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { clearSession, loadSession, saveSession } from '@/auth/sessionStore';
import { API_URL } from '@/constants/api';
import { useChanges } from '@/hooks/useChanges';
import { asObject } from '@/utils/format';
import { isTokenInUse, sendJson, setAuthToken, setUnauthorizedHandler, type JsonResult } from '@/utils/request';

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
  /** The API's answer to POST /auth/signup. */
  result: JsonResult;
  /**
   * True when the account was made, but the answer had no login token to log in with.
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
  /** POST /auth/signin. Logs in when it works. */
  login: (username: string, password: string) => Promise<JsonResult>;
  /** POST /auth/signup: makes the account and logs in as it, in one request. */
  register: (account: NewAccount) => Promise<RegisterResult>;
  /** PUT /users/<id> with just the fields that changed. */
  updateProfile: (changes: ProfileChanges) => Promise<JsonResult>;
  /** DELETE /users/<id> (with your pallettes and colors), then logs out. */
  deleteAccount: () => Promise<JsonResult>;
  /** The Log out button: POST /auth/logout ends this login on the server too, and the app forgets it. */
  signOut: () => void;
  /** Forgets the login on this phone (or browser). The notice shows on the Log in screen. */
  logout: (notice?: string) => void;
  clearNotice: () => void;
};

/** The CRUD app's messages for a login that ends by itself. */
export const EXPIRED = 'Your login has expired. Log in again.';
export const DELETED = 'Your account was deleted.';
/** For an account that was made, when its answer had no login token. */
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
 * - The login ends by itself when the token runs out (2 hours on the API), or when
 *   the API turns the token down (a 401), like after the server forgot its login.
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

  // A 401 to a request with the token in use means the login is over: log out, and
  // the screens that need a login go to Log in with the expiry message.
  useEffect(() => {
    setUnauthorizedHandler(() => logout(EXPIRED));
    return () => setUnauthorizedHandler(null);
  }, [logout]);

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
        // Someone logged out, or in as someone else, while it was checking: that login stays.
        if (cancelled || !isTokenInUse(token)) return;
        if (answer.status === 401) logout(EXPIRED);
        // It worked: the API sent the user as they are now.
        else if (answer.ok && isUser(fresh)) startSession(token, fresh);
        // The API is down or slow: stay logged in with the saved user.
        else setState({ status: 'authenticated', user, token, notice: null });
      } catch {
        if (!cancelled && isTokenInUse(token)) setState({ status: 'authenticated', user, token, notice: null });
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

  // POST /auth/signin, the class video's name for logging in (POST /auth/login does the same).
  const login = useCallback(
    async (username: string, password: string) => {
      const result = await sendJson('POST', 'auth/signin', { username: username.trim(), password });
      const token = result.answer?.token;
      const user = result.answer?.data;
      if (result.ok && typeof token === 'string' && isUser(user)) startSession(token, user);
      return result;
    },
    [startSession],
  );

  // POST /auth/signup makes the account and sends its login token back, like the CRUD
  // app's Register page, so the new account is logged in with no second request.
  const register = useCallback(
    async (account: NewAccount): Promise<RegisterResult> => {
      const result = await sendJson('POST', 'auth/signup', account);
      if (!result.ok) return { result, logInNext: false };
      changed();
      const token = result.answer?.token;
      const user = result.answer?.data;
      if (typeof token === 'string' && isUser(user)) {
        startSession(token, user);
        return { result, logInNext: false };
      }
      setState(current => ({ ...current, notice: CREATED }));
      return { result, logInNext: true };
    },
    [startSession, changed],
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

  // Log out: POST /auth/logout deletes this login's session on the server, so the token
  // stops working everywhere. The app forgets the login right away without waiting for
  // the answer, so Log out works offline too. (Then the token just runs out by itself.)
  const { token } = state;
  const signOut = useCallback(() => {
    if (token) {
      fetch(`${API_URL}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(
        () => {},
      );
    }
    logout();
  }, [token, logout]);

  const clearNotice = useCallback(() => setState(current => ({ ...current, notice: null })), []);

  const value = useMemo(
    () => ({ ...state, login, register, updateProfile, deleteAccount, signOut, logout, clearNotice }),
    [state, login, register, updateProfile, deleteAccount, signOut, logout, clearNotice],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

/** Who's logged in, and the actions that log in and out. */
export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth needs an AuthProvider around the app');
  return value;
}
