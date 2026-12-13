// Helpers for the path typed in the query bar, like "pallettes?page=2&limit=6".
// The bar already shows the API's address, so a path is everything after it.
// Same as the CRUD app's (CRUDAPI/src/utils/paths.ts).
import { API_URL } from '@/constants/api';

/**
 * What a list asks for when nothing else is typed: page 1, with 12 cards.
 * 12 fills rows of 1, 2, 3 or 4 cards with no gap at the end.
 */
export const DEFAULT_QUERY = 'page=1&limit=12';

/** The scheme at the start of an address, like http:// or https://. */
const SCHEME = /^[a-z][a-z\d+.-]*:\/\//i;

/**
 * True when text starts with start, and start isn't just half of a longer word.
 * - "host/api/colors" starts with "host/api" → true
 * - "host/apis" starts with "host/api" → false
 */
function startsWithPart(text: string, start: string): boolean {
  return start !== '' && text.toLowerCase().startsWith(start.toLowerCase()) && /^(?:[/?#]|$)/.test(text.slice(start.length));
}

/**
 * Takes the API's address off the front, since the bar already shows it.
 * - "https://…herokuapp.com/api/colors" → "colors"
 * - "/api/colors" → "colors"
 * - "api/colors" → "colors"
 */
export function normalizePath(input: string): string {
  let path = input.trim();

  const root = API_URL.replace(/\/+$/, '');
  const withoutScheme = root.replace(SCHEME, '');
  const host = withoutScheme.split('/')[0];
  const known = [root, withoutScheme, host].find(start => startsWithPart(path, start));
  if (known) path = path.slice(known.length);
  // Any other http://host comes off too, since requests only go to this API.
  else path = path.replace(/^[a-z][a-z\d+.-]*:\/\/[^/?#]*/i, '');
  path = path.replace(/^\/+/, '');

  // The API's own path ("api") comes off as well.
  const apiPath = withoutScheme.slice(host.length).replace(/^\/+|\/+$/g, '');
  if (startsWithPart(path, apiPath)) path = path.slice(apiPath.length).replace(/^\/+/, '');
  return path;
}

/** The route without the query string: "pallettes/123?x=1" → "pallettes/123" */
export function routeOf(path: string): string {
  return path.split('?')[0].replace(/\/+$/, '');
}

/** The query string without the route: "colors?sort=-name" → "sort=-name" */
export function queryOf(path: string): string {
  const start = path.indexOf('?');
  return start === -1 ? '' : path.slice(start + 1);
}

/**
 * Makes a query string safe to send.
 * A # would cut off the rest of the address before it reaches the server,
 * so hexcode=#ff4500 is sent as hexcode=%23ff4500.
 */
export function toRequestQuery(query: string): string {
  return query.replace(/#/g, '%23');
}

/** The query string as it was typed, for the bar: with spaces and # put back. */
export function readableQuery(query: string): string {
  return query.replace(/%20/g, ' ').replace(/%23/gi, '#');
}

/** Splits off the query string: "colors?skip=2&limit=5" → ["colors", ["skip=2", "limit=5"]] */
function splitQuery(path: string): [string, string[]] {
  const start = path.indexOf('?');
  if (start === -1) return [path, []];
  return [path.slice(0, start), path.slice(start + 1).split('&').filter(Boolean)];
}

/** Decodes one part of a query string, or leaves it as it is if it can't. */
function decode(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return text;
  }
}

/** The key of one part of a query string, decoded: "opacity%5Bgte%5D=50" → "opacity[gte]" */
function keyOf(part: string): string {
  return decode(part.split('=')[0]);
}

/** True when the query string has the key: ("colors?skip=5", "skip") → true */
export function hasParam(path: string, key: string): boolean {
  return splitQuery(path)[1].some(part => keyOf(part) === key);
}

/**
 * The value of a key in the query string, or null when it isn't there.
 * - ("colors?pallette=abc&page=1", "pallette") → "abc"
 */
export function paramValue(path: string, key: string): string | null {
  const part = splitQuery(path)[1].find(item => keyOf(item) === key);
  if (part === undefined) return null;
  return decode(part.includes('=') ? part.slice(part.indexOf('=') + 1) : '');
}

/**
 * True when the query string only picks a page, with no filter, sort or select.
 * - "page=2&limit=12" → true
 * - "sort=-name&page=2" → false
 */
export function onlyPages(query: string): boolean {
  return splitQuery(`?${query}`)[1].every(part => ['page', 'limit'].includes(keyOf(part)));
}

/**
 * Sets page=N in the query string (or adds it at the end), and keeps the rest.
 * - ("colors?page=1&limit=6", 2) → "colors?page=2&limit=6"
 */
export function setPageParam(path: string, page: number): string {
  const [route, parts] = splitQuery(path);
  let found = false;
  const next = parts.map(part => {
    if (keyOf(part) !== 'page') return part;
    found = true;
    return `page=${page}`;
  });
  if (!found) next.push(`page=${page}`);
  return `${route}?${next.join('&')}`;
}
