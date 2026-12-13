import { API_URL, type Method } from '@/constants/api';
import { asObject, toText, type JsonObject } from '@/utils/format';
import { queryOf, routeOf, toRequestQuery } from '@/utils/paths';

/**
 * Sends a request to the API and returns its JSON answer.
 * An error answer (status 400 and up) throws an Error with the API's own message.
 */
export async function requestJson(url: string, init?: RequestInit): Promise<JsonObject | null> {
  const res = await fetch(url, init);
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
 * Sends a POST, PUT or DELETE, like the CRUD app's search bar does.
 * - The body is sent just as it was typed, so JSON with a mistake in it gets the API's 400.
 * - Every answer comes back as a result, even a 404. That's the API answering, not a crash.
 * - It only throws when the API can't be reached (see errorText).
 */
export async function sendChange(method: Method, path: string, body?: string): Promise<ChangeResult> {
  // The # in a query string is sent as %23, the same as for GET.
  const query = queryOf(path);
  const url = `${API_URL}/${routeOf(path)}${query ? `?${toRequestQuery(query)}` : ''}`;
  const started = Date.now();

  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body,
  });
  // A DELETE can answer with no body at all, so this is null then.
  const answer = asObject(await res.json().catch(() => null));
  const errors = Object.entries(asObject(answer?.errors) ?? {});

  return {
    method,
    path,
    status: res.status,
    statusLabel: `${res.status} ${res.statusText || STATUS_TEXT[res.status] || ''}`.trim(),
    timeMs: Date.now() - started,
    message: typeof answer?.message === 'string' ? answer.message : '',
    errors: Object.fromEntries(errors.map(([field, text]) => [field, toText(text)])),
  };
}
