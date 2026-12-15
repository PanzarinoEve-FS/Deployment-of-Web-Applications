import { useId } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import Swatch from '@/components/cards/Swatch';
import { colors } from '@/constants/theme';

import { describedBy, fieldStyles } from './fieldStyles';

/** The squares to tap: 0, 10, 20 … 100. */
const STEPS = Array.from({ length: 11 }, (_, index) => index * 10);

type OpacityFieldProps = {
  /** The opacity as typed, like "80". */
  value: string;
  onChange: (value: string) => void;
  /** The color's hex code, so each square shows it at that opacity. */
  hexcode: string;
  error?: string;
};

/**
 * The color's opacity, from 0 (see-through) to 100 (solid).
 *
 * React Native has no slider built in, so instead of the CRUD app's slider there's
 * a box to type any number in, and a row of 11 squares showing the color at
 * 0%, 10% … 100%. Tapping a square picks that opacity.
 */
export default function OpacityField({ value, onChange, hexcode, error }: OpacityFieldProps) {
  const number = value.trim() === '' ? NaN : Number(value);
  const shown = Number.isFinite(number) ? `${number}%` : '?';
  const hint = 'Type a number, or tap a square.';
  const noteId = `${useId()}-note`;

  return (
    <View style={fieldStyles.field}>
      <Text aria-hidden style={fieldStyles.label}>
        Opacity
        <Text style={fieldStyles.labelNote}> {shown} (0 is see-through, 100 is solid)</Text>
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        aria-label="Opacity, from 0 to 100"
        keyboardType="decimal-pad"
        inputMode="decimal"
        maxLength={6}
        accessibilityHint={Platform.OS === 'web' ? undefined : error || hint}
        {...describedBy(noteId, Boolean(error))}
        style={[fieldStyles.input, styles.input, Boolean(error) && fieldStyles.inputError]}
      />
      <View role="radiogroup" aria-label="Opacity squares" style={styles.steps}>
        {STEPS.map(step => {
          const picked = number === step;
          return (
            <Pressable
              key={step}
              role="radio"
              aria-checked={picked}
              aria-label={`${step}%`}
              onPress={() => onChange(String(step))}
              style={[styles.step, picked && styles.picked]}
            >
              <Swatch hexcode={hexcode} opacity={step} hidden />
            </Pressable>
          );
        })}
      </View>
      <Text nativeID={noteId} style={[fieldStyles.note, Boolean(error) && fieldStyles.error]}>
        {error || hint}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    width: 110,
  },
  steps: {
    flexDirection: 'row',
    gap: 2,
  },
  // Each square gets an equal share of the row, and is tall enough to tap.
  step: {
    flex: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  picked: {
    borderColor: colors.ink,
  },
});
