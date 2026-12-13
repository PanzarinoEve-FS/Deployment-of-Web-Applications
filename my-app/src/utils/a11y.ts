import { Platform, StyleSheet } from 'react-native';

/**
 * Marks the link or page button for the page you're on, for screen readers.
 * - Web: aria-current="page", like the CRUD app.
 * - Phone: read out as "selected", since React Native has no aria-current.
 */
export function markCurrent(current: boolean): { 'aria-current'?: 'page'; 'aria-selected'?: boolean } {
  if (!current) return {};
  return Platform.OS === 'web' ? { 'aria-current': 'page' } : { 'aria-selected': true };
}

const styles = StyleSheet.create({
  visuallyHidden: {
    position: 'absolute',
    left: -10000,
    width: 1,
    height: 1,
    overflow: 'hidden',
  },
});

/**
 * Hides something from the eye, but not from screen readers:
 * it moves off the screen instead of disappearing.
 */
export const visuallyHidden = styles.visuallyHidden;
