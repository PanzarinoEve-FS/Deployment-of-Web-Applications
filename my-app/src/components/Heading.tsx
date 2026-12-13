import type { ReactNode, Ref } from 'react';
import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import type { HeadingRef } from '@/navigation/focus';

type HeadingProps = {
  children: ReactNode;
  /** 1 is the biggest, 6 the smallest. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Only for a screen's main heading, from useHeadingRef, so the focus can move to it. */
  ref?: Ref<HeadingRef>;
};

/**
 * On the web, tabIndex -1 lets the app move the focus to a heading, while the Tab key still skips it. 
 * React Native's types don't list it for Text, but React Native for Web supports it.
 */
const focusable = (Platform.OS === 'web' ? { tabIndex: -1 } : {}) as unknown as TextProps;

/**
 * A heading, from level 1 (biggest) to 6.
 *
 * role="heading" tells screen readers it's a heading. 
 * On the web it also becomes a real `<h1>`–`<h6>` tag, picked by aria-level. 
 * Keep the role as "heading": "h1"–"h6" aren't roles so a role like "h3" gives a plain `<div>`.
 */
export default function Heading({ children, level = 1, ref }: HeadingProps) {
  return (
    <Text
      ref={ref}
      role="heading"
      aria-level={level}
      {...(ref ? focusable : {})}
      style={[styles.heading, sizes[level], ref ? styles.focusTarget : null]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  // The CRUD app's heading font (Twentieth Century).
  heading: {
    fontFamily: fonts.ui,
    fontWeight: 'bold',
    color: colors.ink,
  },
  // No focus outline: a heading can't be pressed, and screen readers read it out.
  focusTarget: {
    outlineWidth: 0,
  },
});

// The text size for each level.
const sizes = StyleSheet.create({
  1: { fontSize: 32 },
  2: { fontSize: 24 },
  3: { fontSize: 20 },
  4: { fontSize: 18 },
  5: { fontSize: 16 },
  6: { fontSize: 14 },
});
