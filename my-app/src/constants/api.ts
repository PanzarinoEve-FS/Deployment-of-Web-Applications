/**
 * The CRUD API on Heroku. Its JSON answers live under /api.
 *
 * To use another copy of the API, like one on your computer, set EXPO_PUBLIC_API_URL:
 * `EXPO_PUBLIC_API_URL=http://localhost:3000/api npm run dev`
 */
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://deployment-of-web-applications-5bcb18db45cd.herokuapp.com/api';

/**
 * The methods the query bar can send, in the order its menu lists them.
 * - GET reads a list.
 * - POST adds one, PUT changes one, and DELETE deletes one.
 */
export const METHODS = ['GET', 'POST', 'PUT', 'DELETE'] as const;

/** One of the METHODS, like "GET". */
export type Method = (typeof METHODS)[number];

/**
 * The address shown at the start of the query bar.
 * - A long one, like Heroku's, is cut to ".../api" so there's room to type.
 * - A short one, like http://localhost:3000/api, shows in full.
 */
export function apiLabel(): string {
  return API_URL.replace(/\/+$/, '').replace(/^https?:\/\/[^/]{20,}(?=\/|$)/, '...');
}
