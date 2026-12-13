import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, type GestureResponderEvent } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { visuallyHidden } from '@/utils/a11y';

/**
 * Where the link points: the `<main>` element, which has id="main" in App.tsx.
 * React Native's types don't list href, but React Native for Web makes it a real `<a href>`.
 */
const TO_MAIN = { href: '#main' };

type SkipLinkProps = {
  /** Moves the focus to the main content. */
  onPress: () => void;
};

/**
 * "Skip to main content": the first thing the Tab key reaches on the web.
 *
 * It's hidden until it has the focus, then shows in the top corner. 
 * Pressing it skips past the header's links, straight to the query bar. 
 * Phones have no Tab key, so it's web only.
 */
export default function SkipLink({ onPress }: SkipLinkProps) {
  const [focused, setFocused] = useState(false);
  if (Platform.OS !== 'web') return null;

  const skip = (event: GestureResponderEvent) => {
    // Moves the focus without adding #main to the address.
    event.preventDefault();
    onPress();
  };

  return (
    <Pressable
      {...TO_MAIN}
      role="link"
      onPress={skip}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={focused ? styles.shown : visuallyHidden}
    >
      <Text style={styles.text}>Skip to main content</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // White on black over the header's top corner, like the CRUD app's main button.
  shown: {
    position: 'absolute',
    top: 8,
    left: 8,
    zIndex: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.ink,
  },
  text: {
    fontFamily: fonts.ui,
    fontSize: 16,
    color: colors.paper,
  },
});
