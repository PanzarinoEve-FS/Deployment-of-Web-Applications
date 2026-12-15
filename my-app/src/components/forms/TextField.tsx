import { useId } from 'react';
import { Platform, Text, TextInput, View, type TextInputProps } from 'react-native';

import { describedBy, fieldStyles as styles, PLACEHOLDER_COLOR } from './fieldStyles';

type TextFieldProps = Omit<TextInputProps, 'style' | 'aria-label'> & {
  label: string;
  /** A tip under the field, like "Up to 20 characters". */
  hint?: string;
  /** What's wrong with it. It shows in red instead of the hint. */
  error?: string;
};

/**
 * A label, a text box, and a line under it, like the CRUD app's FormField.
 * The line is the hint, or the mistake in red once there is one.
 * Screen readers hear the label, then the hint or the mistake.
 */
export default function TextField({ label, hint, error, multiline, ...input }: TextFieldProps) {
  const noteId = `${useId()}-note`;
  const note = error || hint;

  return (
    <View style={styles.field}>
      {/* Hidden from screen readers, since the text box itself is read out with this label. */}
      <Text aria-hidden style={styles.label}>
        {label}
      </Text>
      <TextInput
        {...input}
        aria-label={label}
        multiline={multiline}
        placeholderTextColor={PLACEHOLDER_COLOR}
        // A phone reads the hint (or the mistake) after the label.
        accessibilityHint={Platform.OS === 'web' ? undefined : note}
        {...describedBy(note ? noteId : undefined, Boolean(error))}
        style={[
          styles.input,
          multiline && { minHeight: 96, textAlignVertical: 'top' },
          Boolean(error) && styles.inputError,
        ]}
      />
      {note ? (
        <Text nativeID={noteId} style={[styles.note, Boolean(error) && styles.error]}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}
