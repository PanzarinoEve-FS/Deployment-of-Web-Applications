import type { LinkingOptions } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import { LIST_PAGES, type FormParams, type ListParams, type RootStackParamList } from '@/navigation/routes';
import { paramValue } from '@/utils/paths';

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
 * The addresses of the screens that aren't lists, and the screens that go under each one,
 * so going back from it leads somewhere sensible.
 * - A form for a pallette has Home and Color Pallettes under it.
 * - Log in, Create an account and Profile have Home under them.
 */
const OTHER_PATHS = {
  'new-pallette': 'PalletteForm',
  'edit-pallette': 'PalletteForm',
  'new-color': 'ColorForm',
  'edit-color': 'ColorForm',
  login: 'Login',
  register: 'Register',
  profile: 'Profile',
} as const;

/** The list each form goes back to. */
const FORM_LIST = { PalletteForm: 'Pallettes', ColorForm: 'Colors' } as const;

/**
 * Which address opens which screen, on the web and from a link on a phone:
 * - / → Home
 * - /colors → Colors, page 1
 * - /colors?sort=-name&page=2 → Colors, with params { query: 'sort=-name&page=2' }
 * - /new-pallette → the form for a new pallette
 * - /edit-color?id=6af60c… → the form to change that color
 * - /login, /register and /profile → the account screens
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
    // Home goes under the list, so going back (or pressing "Eve Panzarino") leads to it.
    if (page) {
      return {
        index: 1,
        routes: [{ name: 'Home' }, { name: page.name, params: query === '' ? undefined : { query } }],
      };
    }

    const screen = OTHER_PATHS[route as keyof typeof OTHER_PATHS];
    // An address the app doesn't have opens Home.
    if (!screen) return undefined;
    if (screen === 'PalletteForm' || screen === 'ColorForm') {
      const id = paramValue(`?${query}`, 'id') || undefined;
      const pallette = paramValue(`?${query}`, 'pallette') || undefined;
      // An edit address needs an id.
      if (route.startsWith('edit-') && !id) return undefined;
      const params = route.startsWith('edit-') ? { id } : pallette ? { pallette } : undefined;
      return {
        index: 2,
        routes: [{ name: 'Home' }, { name: FORM_LIST[screen] }, { name: screen, params }],
      };
    }
    return { index: 1, routes: [{ name: 'Home' }, { name: screen }] };
  },

  // Screen → address.
  getPathFromState(state) {
    const route = state.routes[state.index ?? state.routes.length - 1];
    const params = route?.params as (ListParams & FormParams) | undefined;
    const name = route?.name;
    let path = '';

    if (name === 'PalletteForm' || name === 'ColorForm') {
      const noun = name === 'PalletteForm' ? 'pallette' : 'color';
      if (params?.id) path = `edit-${noun}?id=${encodeURIComponent(params.id)}`;
      else if (params?.pallette) path = `new-${noun}?pallette=${encodeURIComponent(params.pallette)}`;
      else path = `new-${noun}`;
    } else if (name === 'Login' || name === 'Register' || name === 'Profile') {
      path = name.toLowerCase();
    } else {
      const page = LIST_PAGES.find(item => item.name === name);
      const query = params?.query;
      path = `${page ? page.path : ''}${query ? `?${query}` : ''}`;
    }
    return `${basePath()}/${path}`;
  },
};
