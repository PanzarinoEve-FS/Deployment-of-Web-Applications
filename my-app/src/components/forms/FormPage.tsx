import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import Heading from '@/components/Heading';
import { pageSide } from '@/constants/layout';
import { colors, fonts } from '@/constants/theme';
import { useHeadingRef } from '@/navigation/focus';

type FormPageProps = {
  /** The page's heading (`<h1>`), like "New pallette". */
  title: string;
  /** A line under the heading. */
  intro?: ReactNode;
  children: ReactNode;
};

/**
 * A screen with a form on it, like the CRUD app's form cards:
 * a heading, then the fields in one column that scrolls.
 * The column stops at 560px wide, so lines stay easy to read on a computer.
 */
export default function FormPage({ title, intro, children }: FormPageProps) {
  const { width } = useWindowDimensions();
  // The <h1>, so the focus can move to it when this screen opens (web).
  const headingRef = useHeadingRef();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingHorizontal: pageSide(width) }]}
      // A tap on a button works while the keyboard is up.
      // On a phone, dragging the form hides the keyboard. Not on the web, where every scroll would.
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
    >
      <View style={styles.column}>
        <View style={styles.header}>
          <Heading level={1} ref={headingRef}>
            {title}
          </Heading>
          {intro ? <Text style={styles.intro}>{intro}</Text> : null}
        </View>
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    paddingTop: 24,
    paddingBottom: 48,
  },
  column: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    gap: 20,
  },
  header: {
    gap: 6,
  },
  intro: {
    fontFamily: fonts.text,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
});
