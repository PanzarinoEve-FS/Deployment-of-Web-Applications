import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';

import { fieldStyles } from './fieldStyles';

export type Choice = {
  value: string;
  label: string;
  /** A colored dot before the label, for a color type. */
  dot?: string;
};

type ChoiceChipsProps = {
  label: string;
  /** Next to the label in brackets, like "pick 1 or 2". */
  note?: string;
  options: Choice[];
  /** The values that are picked, in the order they were picked. */
  selected: string[];
  onToggle: (value: string) => void;
  /** Pick just one (radio buttons). Without it, any number can be picked (checkboxes). */
  single?: boolean;
  /** The most that can be picked. The rest turn off once that many are. */
  max?: number;
  error?: string;
};

/**
 * A row of chips to pick from, like the CRUD app's color type picker.
 * A picked chip is black with white text.
 *
 * Screen readers hear each chip as a checkbox (or a radio button for single),
 * and whether it's checked.
 */
export default function ChoiceChips({
  label,
  note,
  options,
  selected,
  onToggle,
  single,
  max,
  error,
}: ChoiceChipsProps) {
  const full = max !== undefined && selected.length >= max;

  return (
    <View style={fieldStyles.field}>
      {/* The group below is read out with this label, so screen readers skip the text itself. */}
      <Text aria-hidden style={fieldStyles.label}>
        {label}
        {note ? <Text style={fieldStyles.labelNote}> ({note})</Text> : null}
      </Text>
      {/* Read out as "Color types, pick 1 or 2", then the mistake, if there is one. */}
      <View
        role={single ? 'radiogroup' : 'group'}
        aria-label={[label, note, error].filter(Boolean).join(', ')}
        style={styles.chips}
      >
        {options.map(option => {
          const picked = selected.includes(option.value);
          // Once the most are picked, the others turn off until one is unpicked.
          const off = full && !picked && !single;
          return (
            <Pressable
              key={option.value}
              role={single ? 'radio' : 'checkbox'}
              aria-checked={picked}
              aria-disabled={off}
              disabled={off}
              onPress={() => onToggle(option.value)}
              style={({ pressed }) => [styles.chip, (picked || pressed) && styles.picked, off && styles.off]}
            >
              {({ pressed }) => (
                <>
                  {option.dot ? <View style={[styles.dot, { backgroundColor: option.dot }]} /> : null}
                  <Text style={[styles.text, (picked || pressed) && styles.pickedText]}>{option.label}</Text>
                </>
              )}
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={[fieldStyles.note, fieldStyles.error]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  // 36px tall, so it's easy to tap on a phone.
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  picked: {
    backgroundColor: colors.ink,
  },
  // Can't be picked right now.
  off: {
    opacity: 0.4,
  },
  // The color type's dot, with a thin line so white and beige show on white.
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.ink,
  },
  text: {
    fontFamily: fonts.ui,
    fontSize: 14,
    color: colors.ink,
  },
  pickedText: {
    color: colors.paper,
  },
});
