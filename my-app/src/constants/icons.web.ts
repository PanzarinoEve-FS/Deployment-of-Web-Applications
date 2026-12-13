import type { ImageSource } from 'expo-image';

import { basePath } from '@/navigation/linking';

/**
 * The query bar's icons on the web: files on the site itself, in /icons.
 * - `npm run dev` serves the public folder.
 * - `npm run export:web` copies it into the site, under /Deployment-of-Web-Applications/my-app.
 *
 * See icons.ts for where the icons come from.
 */
export const SEARCH_ICON: ImageSource | number = { uri: `${basePath()}/icons/search.svg` };
export const SEND_ICON: ImageSource | number = { uri: `${basePath()}/icons/send.svg` };
