import { useRoute } from '@react-navigation/native';
import { useCallback, type ComponentRef } from 'react';
import { Platform, type Text } from 'react-native';

/** A heading on the screen. On the web, it's the `<h1>` element itself. */
export type HeadingRef = ComponentRef<typeof Text>;

/** The main heading of each open screen, by its route key. */
const headings = new Map<string, HeadingRef>();

/**
 * Hands a screen's main heading to focusHeading, so the focus can move to it.
 * Pass what it returns to `<Heading ref>`.
 */
export function useHeadingRef() {
  const { key } = useRoute();
  return useCallback(
    (heading: HeadingRef | null) => {
      if (heading) headings.set(key, heading);
      else headings.delete(key);
    },
    [key],
  );
}

/**
 * On the web, moves the keyboard focus to a screen's main heading.
 * Screen readers then read the heading out, and the Tab key carries on from there.
 * A phone already moves the focus to a new screen by itself.
 */
export function focusHeading(routeKey: string | undefined) {
  if (Platform.OS !== 'web' || routeKey === undefined) return;
  // Waits one frame, so the new screen is on the page first.
  requestAnimationFrame(() => headings.get(routeKey)?.focus());
}
