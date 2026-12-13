import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';

type CardShellProps = {
  /** What kind of card it is, like "Color". */
  kind: string;
  title: string;
  /** A line under the title. */
  subtitle?: string;
  /** A small black label next to the kind, like "Live". */
  badge?: string;
  /** Buttons along the bottom. */
  buttons?: ReactNode;
  /** The details in the middle. */
  children?: ReactNode;
};

/**
 * The frame every card shares, like the CRUD app's CardShell:
 * what kind it is, a title, the details, and any buttons along the bottom, inside a thin black border.
 *
 * On the web it's an `<article>`, and its title is an `<h2>`, one level under the page's `<h1>`.
 */
export default function CardShell({ kind, title, subtitle, badge, buttons, children }: CardShellProps) {
  return (
    <View role="article" style={styles.card}>
      <View style={styles.header}>
        <View style={styles.kindRow}>
          <Text style={styles.kind}>{kind}</Text>
          {badge ? <Text style={styles.badge}>{badge}</Text> : null}
        </View>
        <Text role="heading" aria-level={2} style={styles.title}>
          {title || 'Untitled'}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {children ? <View style={styles.body}>{children}</View> : null}
      {buttons ? <View style={styles.buttons}>{buttons}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    // Fills its cell, so every card in a row is as tall as the tallest one.
    flexGrow: 1,
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  header: {
    gap: 3,
  },
  kindRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kind: {
    fontFamily: fonts.ui,
    fontSize: 11,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: colors.ink,
  },
  badge: {
    paddingHorizontal: 6,
    backgroundColor: colors.ink,
    color: colors.paper,
    fontFamily: fonts.ui,
    fontSize: 11,
  },
  title: {
    fontFamily: fonts.ui,
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 20,
    color: colors.ink,
  },
  subtitle: {
    fontFamily: fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: colors.ink,
  },
  // Takes any spare height, so the buttons sit at the bottom of the card
  // and line up across a row, like the CRUD app's cards.
  body: {
    flexGrow: 1,
    gap: 10,
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.ink,
  },
});
