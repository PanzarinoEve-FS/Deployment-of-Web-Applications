import { Platform, StyleSheet, Text, useWindowDimensions, View, type TextStyle } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { toText } from '@/utils/format';

type FactsProps = {
  /** Label and value pairs, like ['ID', '6af60c…']. */
  items: [label: string, value: unknown][];
  /**
   * How wide the label column is.
   * The CRUD app sizes it to the longest label, but React Native has no CSS grid,
   * so each card says how wide.
   */
  labelWidth?: number;
};

/**
 * On the web, a long word (like an ID or America/New_York) breaks to fit its column,
 * like overflow-wrap: anywhere in the CRUD app. Phones already do this.
 * React Native's types don't list wordBreak, but React Native for Web supports it.
 */
const breakLongWords = Platform.OS === 'web' ? ({ wordBreak: 'break-word' } as unknown as TextStyle) : undefined;

/**
 * Label and value pairs in two columns.
 * Missing values are left out, so there are no empty rows.
 */
export default function Facts({ items, labelWidth = 64 }: FactsProps) {
  // Bigger text in the phone's settings makes the labels wider, so the column grows with it.
  const { fontScale } = useWindowDimensions();
  const shown = items.filter(([, value]) => value !== undefined && value !== null && value !== '');
  if (shown.length === 0) return null;

  return (
    <View style={styles.facts}>
      {shown.map(([label, value]) => (
        <View key={label} style={styles.fact}>
          <Text style={[styles.label, { width: labelWidth * fontScale }]}>{label}</Text>
          {/* selectable: on a phone, press and hold a value (like an ID) to copy it, for PUT or DELETE. */}
          <Text selectable style={[styles.value, breakLongWords]}>
            {toText(value)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  facts: {
    gap: 3,
  },
  fact: {
    flexDirection: 'row',
    gap: 16,
  },
  label: {
    // Keeps its width, so the values line up.
    flexShrink: 0,
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 21,
    color: colors.ink,
  },
  value: {
    // Takes the rest of the row and wraps, so a long ID stays inside the card.
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: colors.ink,
  },
});
