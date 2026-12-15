import { useId, type ComponentRef, type Ref } from 'react';
import { Platform, Text, TextInput, View, type TextInputProps } from 'react-native';

import { describedBy, fieldStyles as styles, PLACEHOLDER_COLOR } from './fieldStyles';

/** The text box inside a TextField, for focusing it, like moving on to the next field. */
export type TextFieldInput = ComponentRef<typeof TextInput>;

type TextFieldProps = Omit<TextInputProps, 'style' | 'aria-label'> & {
  /** Points at the text box itself. */
  ref?: Ref<TextFieldInput>;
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
export default function TextField({ ref, label, hint, error, multiline, ...input }: TextFieldProps) {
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
        ref={ref}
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
