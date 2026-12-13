import { createNavigationContainerRef } from '@react-navigation/native';

import { paramValue } from '@/utils/paths';

/**
 * What a list screen gets: the query string for its GET request, like "sort=-name&page=2".
 * Without one, the list shows its first page.
 */
export type ListParams = { query?: string } | undefined;

/** Every route in the stack navigator, and the params each one takes. */
export type RootStackParamList = {
  Home: undefined;
  Colors: ListParams;
  Pallettes: ListParams;
  Users: ListParams;
  GeoData: ListParams;
};

/** The name of any screen. */
export type ScreenName = keyof RootStackParamList;
/** Any screen except Home: the four lists. */
export type ListScreenName = Exclude<ScreenName, 'Home'>;

/** One list's route. */
export type ListPage = {
  name: ListScreenName;
  /** The title, like "Color Pallettes". */
  title: string;
  /** Its address on the web (/colors), which is also its API route (GET /api/colors). */
  path: string;
  /** What one item and many items are called, like ['color', 'colors']. */
  noun: [singular: string, plural: string];
};

/** The four lists, by screen name. */
export const PAGES: Record<ListScreenName, ListPage> = {
  Colors: { name: 'Colors', title: 'Colors', path: 'colors', noun: ['color', 'colors'] },
  Pallettes: { name: 'Pallettes', title: 'Color Pallettes', path: 'pallettes', noun: ['pallette', 'pallettes'] },
  Users: { name: 'Users', title: 'Users', path: 'users', noun: ['user', 'users'] },
  GeoData: { name: 'GeoData', title: 'Geo Data', path: 'geo-data', noun: ['place', 'places'] },
};

/** The same four lists, as an array. */
export const LIST_PAGES = Object.values(PAGES);

/**
 * Lets App see which screen is open.
 * The header sits outside the stack, so it can't ask the navigator itself.
 */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

/** The name of the screen on top of the stack. */
export function currentScreen(): ScreenName | undefined {
  const name = navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined;
  if (name === 'Home') return name;
  return LIST_PAGES.find(item => item.name === name)?.name;
}

/**
 * A screen's name, for the browser tab and for screen readers.
 * - Home → "CRUD API"
 * - Colors → "Colors"
 * - Colors with page=2 in its query string → "Colors, page 2"
 */
export function screenTitle(route?: { name: string; params?: object }): string {
  const page = LIST_PAGES.find(item => item.name === route?.name);
  if (!page) return 'CRUD API';
  const query = (route?.params as ListParams)?.query;
  const number = query ? paramValue(`?${query}`, 'page') : null;
  return number ? `${page.title}, page ${number}` : page.title;
}
