import { API_URL, type Method } from '@/constants/api';
import { asObject, toText, type JsonObject } from '@/utils/format';
import { queryOf, routeOf, toRequestQuery } from '@/utils/paths';

/**
 * The login token, while someone's logged in. useAuth sets it.
 * Like the CRUD app, every request carries it. The pallettes, colors and users
 * need it (4.9), and each user only gets their own pallettes and colors.
 */
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

/** True while this token is still the one in use: no one logged out, or in as someone else, since. */
export function isTokenInUse(token: string) {
  return authToken === token;
}

/** "Authorization: Bearer <token>" while someone's logged in, or nothing. */
function authHeaders(): Record<string, string> {
  return authToken ? { Authorization: `Bearer ${authToken}` } : {};
}

/**
 * What to do when the API turns the login token down (401), like after it ran out
 * or the server forgot its login. useAuth sets it to log out, so Log in shows up.
 */
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

/** The routes that log in. Their 401 means a wrong username or password, not a bad token. */
const LOGIN_ROUTE = /(^|\/)auth\/(login|signin)$/i;

/**
 * Calls the handler above for a 401 to a request that sent the token that's still in use.
 * A 401 for a guest, for an older login, or from logging in (a wrong password) changes nothing.
 * address is the request's path or its whole URL.
 */
function checkLogin(status: number, sentToken: string | null, address: string) {
  if (status !== 401 || sentToken === null || sentToken !== authToken) return;
  if (LOGIN_ROUTE.test(routeOf(address))) return;
  onUnauthorized?.();
}

/** How long a POST, PUT or DELETE waits for an answer, like the CRUD app's 15 seconds. */
const TIMEOUT_MS = 15000;
const TIMEOUT_TEXT = 'The server took too long to answer. Try again.';

/**
 * Sends a request to the API and returns its JSON answer.
 * An error answer (status 400 and up) throws an Error with the API's own message.
 */
export async function requestJson(url: string, init?: RequestInit): Promise<JsonObject | null> {
  const sentToken = authToken;
  const res = await fetch(url, {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers as Record<string, string>) },
  });
  checkLogin(res.status, sentToken, url);
  const body = asObject(await res.json().catch(() => null));
  if (!res.ok) {
    throw new Error(typeof body?.message === 'string' ? body.message : `The API answered ${res.status}`);
  }
  return body;
}

/**
 * The words to show for an error.
 * fetch throws a TypeError when there's no connection, or the browser blocks the request.
 */
export function errorText(error: unknown): string {
  if (error instanceof TypeError) return `Could not reach the API (${error.message}).`;
  return error instanceof Error ? error.message : String(error);
}

/**
 * The words for each status code, like the CRUD app's (CRUDAPI/src/utils/format.ts).
 * They're used when the answer doesn't have its own. Answers over HTTP/2 never do.
 */
const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  413: 'Payload Too Large',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  504: 'Gateway Timeout',
};

/** The API's answer to a POST, PUT or DELETE, for the line under the query bar. */
export type ChangeResult = {
  method: Method;
  /** Where it went, like "colors/6af60c…". */
  path: string;
  /** The status code, like 201. */
  status: number;
  /** The status code and its words, like "201 Created". */
  statusLabel: string;
  /** How long the answer took, in milliseconds. */
  timeMs: number;
  /** The API's message, like "Color created". */
  message: string;
  /** The API's message for each field that's wrong, like { name: "Name is required" }. */
  errors: Record<string, string>;
};

/**
 * Sends a request and reads the answer, for sendChange and sendJson.
 * It only throws when the API can't be reached, or takes longer than 15 seconds.
 */
async function send(method: Method, path: string, body?: string) {
  // The # in a query string is sent as %23, the same as for GET.
  const query = queryOf(path);
  const url = `${API_URL}/${routeOf(path)}${query ? `?${toRequestQuery(query)}` : ''}`;
  const started = Date.now();
  // Stops waiting after 15 seconds.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const sentToken = authToken;
    const res = await fetch(url, {
      method,
      headers: { ...authHeaders(), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body,
      signal: controller.signal,
    });
    checkLogin(res.status, sentToken, path);
    // A DELETE can answer with no body at all, so this is null then.
    const answer = asObject(await res.json().catch(() => null));
    const errors = Object.entries(asObject(answer?.errors) ?? {});

    const result: ChangeResult = {
      method,
      path,
      status: res.status,
      statusLabel: `${res.status} ${res.statusText || STATUS_TEXT[res.status] || ''}`.trim(),
      timeMs: Date.now() - started,
      message: typeof answer?.message === 'string' ? answer.message : '',
      errors: Object.fromEntries(errors.map(([field, text]) => [field, toText(text)])),
    };
    return { result, answer };
  } catch (error) {
    if (controller.signal.aborted) throw new Error(TIMEOUT_TEXT);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Sends a POST, PUT or DELETE, like the CRUD app's search bar does.
 * - The body is sent just as it was typed, so JSON with a mistake in it gets the API's 400.
 * - Every answer comes back as a result, even a 404. That's the API answering, not a crash.
 * - It only throws when the API can't be reached (see errorText).
 */
export async function sendChange(method: Method, path: string, body?: string): Promise<ChangeResult> {
  return (await send(method, path, body)).result;
}

/** The API's answer to one of the app's own requests, like a form's POST. */
export type JsonResult = ChangeResult & {
  /** True for a 2xx answer: it worked. */
  ok: boolean;
  /** The whole JSON answer, like { message, data, token }. */
  answer: JsonObject | null;
};

/**
 * Sends a request from one of the app's forms or buttons, with an object as its JSON body.
 * Like sendChange, an error answer comes back as a result, and only a request that
 * couldn't be sent throws.
 */
export async function sendJson(method: Method, path: string, body?: object): Promise<JsonResult> {
  const { result, answer } = await send(method, path, body === undefined ? undefined : JSON.stringify(body));
  return { ...result, ok: result.status >= 200 && result.status < 300, answer };
}

/**
 * One line about an answer, like the CRUD app's notices:
 * "POST /pallettes: 201 Created. Pallette created"
 */
export function resultText(result: ChangeResult): string {
  const line = `${result.method} /${result.path}: ${result.statusLabel}`;
  return result.message ? `${line}. ${result.message}` : line;
}
