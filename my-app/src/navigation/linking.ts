import type { LinkingOptions } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import { LIST_PAGES, type ListParams, type RootStackParamList } from '@/navigation/routes';

/**
 * Where GitHub Pages serves the app: /Deployment-of-Web-Applications/my-app
 * (experiments.baseUrl in app.config.ts). Expo puts it in EXPO_BASE_URL when it builds the app.
 */
const BASE_URL = (process.env.EXPO_BASE_URL ?? '').replace(/\/+$/, '');

/**
 * The start of every address in the browser.
 * - GitHub Pages: the base URL.
 * - `npm run dev`: nothing, since it serves the app at /.
 */
export function basePath(): string {
  if (Platform.OS !== 'web' || BASE_URL === '') return '';
  return window.location.pathname.startsWith(BASE_URL) ? BASE_URL : '';
}

/**
 * Which address opens which screen, on the web and from a link on a phone:
 * - / → Home
 * - /colors → Colors, page 1
 * - /colors?sort=-name&page=2 → Colors, with params { query: 'sort=-name&page=2' }
 *
 * The query string is kept exactly as it was typed, because the CRUD API runs its
 * steps in that order: sort=-name&limit=3 isn't the same as limit=3&sort=-name.
 */
export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL('/')],

  // Address → screens.
  getStateFromPath(path) {
    const base = basePath();
    const address = base !== '' && path.startsWith(base) ? path.slice(base.length) : path;
    const start = address.indexOf('?');
    const route = (start === -1 ? address : address.slice(0, start))
      .replace(/^\/+|\/+$/g, '')
      .replace(/\.html$/, '')
      .toLowerCase();
    const query = start === -1 ? '' : address.slice(start + 1);

    if (route === '' || route === 'index') return { routes: [{ name: 'Home' }] };
    const page = LIST_PAGES.find(item => item.path === route);
    // An address the app doesn't have opens Home.
    if (!page) return undefined;
    // Home goes under the list, so going back (or pressing "Eve Panzarino") leads to it.
    return {
      index: 1,
      routes: [{ name: 'Home' }, { name: page.name, params: query === '' ? undefined : { query } }],
    };
  },

  // Screen → address.
  getPathFromState(state) {
    const route = state.routes[state.index ?? state.routes.length - 1];
    const page = LIST_PAGES.find(item => item.name === route?.name);
    const query = (route?.params as ListParams)?.query;
    return `${basePath()}/${page ? page.path : ''}${query ? `?${query}` : ''}`;
  },
};
