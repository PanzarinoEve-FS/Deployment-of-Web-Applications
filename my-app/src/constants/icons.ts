import type { ImageSource } from 'expo-image';

/**
 * The query bar's two icons, from Font Awesome Free 7.3.1 (CC BY 4.0):
 * - SEARCH_ICON: the magnifying glass, for GET.
 * - SEND_ICON: the paper plane, for POST, PUT and DELETE.
 *
 * Just those two files were downloaded, to public/icons, with Font Awesome's credit inside them.
 * - iPhone and Android: the files are built into the app.
 * - Web: the site serves them instead (see icons.web.ts).
 */
export const SEARCH_ICON: ImageSource | number = require('../../public/icons/search.svg');
export const SEND_ICON: ImageSource | number = require('../../public/icons/send.svg');
