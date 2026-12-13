import { Platform } from 'react-native';

import type { Method } from '@/constants/api';

/**
 * The CRUD app's colors (CRUDAPI/src/app/globals.css): black text and lines on white.
 * The only other colors are green, red, brown, the method colors, and the colors in the swatches.
 */
export const colors = {
  ink: '#000000', // text and lines
  paper: '#ffffff', // background
  ok: '#1d6f39', // green: "Online" and answers that worked (2xx)
  bad: '#b3261e', // red: errors and "Offline"
  warn: '#8a5300', // brown: warnings and answers like 404 (4xx)
  highlight: '#f0f0f0', // light grey behind a pressed button, or the menu item you're on
  checker: '#d0d4da', // grey squares behind a see-through color
};

/**
 * One color for each method, like Postman's: GET green, POST yellow, PUT blue, DELETE orange.
 *
 * Bright yellow or orange text is too pale to read on white, so these are darker shades.
 * Each one has a contrast of at least 4.5:1 (the WCAG AA minimum)
 * on white, and on the highlight grey.
 */
export const methodColors: Record<Method, string> = {
  GET: colors.ok, // green, 6.2:1
  POST: '#846800', // yellow, 5.3:1
  PUT: '#1d4ed8', // blue, 6.7:1
  DELETE: '#b34a00', // orange, 5.4:1
};

/**
 * The CRUD app's fonts: New Caledonia for text, and Twentieth Century for
 * headings, labels and buttons.
 *
 * A phone can't try a list of fonts like a browser can, so it gets one it
 * already has that looks alike:
 * - iPhone: Georgia and Futura.
 * - Android: the built-in serif and sans-serif.
 */
export const fonts = {
  // Body text.
  text: Platform.select({
    web: "'New Caledonia LT Std', 'New Caledonia', Caledonia, Georgia, 'Times New Roman', serif",
    ios: 'Georgia',
    default: 'serif',
  }),
  // Headings, labels and buttons.
  ui: Platform.select({
    web: "'Twentieth Century', 'Twentieth Century MT', 'Twentieth Century Std', 'Tw Cen MT', 'Tw Cen MT Std', Futura, 'Century Gothic', 'Avenir Next', sans-serif",
    ios: 'Futura',
    default: 'sans-serif',
  }),
  // Addresses and code, like in the query bar.
  code: Platform.select({
    web: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
    ios: 'Menlo',
    default: 'monospace',
  }),
};
