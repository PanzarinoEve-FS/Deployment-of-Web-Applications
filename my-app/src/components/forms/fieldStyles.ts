import { Platform, StyleSheet } from 'react-native';

import { colors, fonts } from '@/constants/theme';

/**
 * Props that only the web understands, for a form field:
 * - aria-invalid marks a field with a mistake in it.
 * - aria-describedby reads out the hint or the mistake after the label.
 * React Native's types don't list them, but React Native for Web passes them on to the HTML.
 * A phone reads the hint from accessibilityHint instead.
 */
export function describedBy(noteId: string | undefined, invalid: boolean): object {
  if (Platform.OS !== 'web') return {};
  return { 'aria-describedby': noteId, 'aria-invalid': invalid };
}

/** The styles every form field shares, like the CRUD app's FormField. */
export const fieldStyles = StyleSheet.create({
  field: {
    gap: 6,
  },
  label: {
    fontFamily: fonts.ui,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  // The part of a label in brackets, like "(pick 1 or 2)".
  labelNote: {
    fontFamily: fonts.text,
    fontSize: 14,
    fontWeight: '400',
  },
  // 16px text, so Safari on an iPhone doesn't zoom in when a field is tapped.
  input: {
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
    fontFamily: fonts.text,
    fontSize: 16,
    color: colors.ink,
  },
  // A field with a mistake gets a thicker red line.
  inputError: {
    borderColor: colors.bad,
    borderWidth: 2,
  },
  // The hint under a field, or the mistake in red in its place.
  note: {
    fontFamily: fonts.text,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  error: {
    color: colors.bad,
  },
});

/** The grey for placeholder text. It has a contrast of 5.3:1 on white. */
export const PLACEHOLDER_COLOR = '#6b6b6b';
