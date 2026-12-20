import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import Heading from '@/components/Heading';
import QueryBar from '@/components/QueryBar';
import { pageSide } from '@/constants/layout';
import { colors, fonts } from '@/constants/theme';
import { useHeadingRef } from '@/navigation/focus';

/** The Home screen: the first screen in the stack, before a list is open. */
export default function HomeScreen() {
  const { width } = useWindowDimensions();
  // The <h1>, so the focus can move to it when you come back to Home.
  const headingRef = useHeadingRef();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingHorizontal: pageSide(width) }]}
      // Pressing Search works while the keyboard is up.
      // On a phone, dragging the page hides the keyboard. Not on the web, where every scroll would.
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
    >
      {/* The query bar comes first, like on the lists. */}
      <QueryBar />
      <View style={styles.intro}>
        <Heading level={1} ref={headingRef}>
          CRUD API
        </Heading>
        <Text style={styles.text}>
          Pick Colors, Color Pallettes, Users or Geo Data at the top to see that list from the CRUD API on Heroku, or
          type a request in the query bar, like colors?sort=-name, and press Enter or the magnifying glass.
        </Text>
        <Text style={styles.text}>
          Log in at the top right first: your pallettes and colors are your own, so only you can see and change them,
          and Colors, Color Pallettes and Users need a login. Geo Data works without one.
        </Text>
        <Text style={styles.text}>
          To add a pallette or a color, open its list and press + New. Each card has Edit and Delete.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  // Fills the screen, so the title and text sit in the middle of the space under the query bar.
  content: {
    flexGrow: 1,
    paddingTop: 24,
    paddingBottom: 48,
  },
  intro: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  text: {
    maxWidth: 420,
    fontFamily: fonts.text,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    color: colors.ink,
  },
});
