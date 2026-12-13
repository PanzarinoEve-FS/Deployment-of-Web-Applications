import { useId } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import type { JsonObject } from '@/utils/format';

type BodyEditorProps = {
  /** The body, as typed. */
  body: string;
  /** Called with the new body on every change. */
  onBodyChange: (body: string) => void;
  /** This list's example, for "Use an example". Without one, that button doesn't show. */
  example?: JsonObject;
};

/** What's wrong with the JSON, or '' when it's fine (or empty). */
function jsonProblem(text: string): string {
  if (!text.trim()) return '';
  try {
    JSON.parse(text);
    return '';
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/**
 * An iPhone's keyboard types curly quotes (“ ” and ‘ ’) in place of straight ones,
 * and JSON only takes straight ones. So they're turned straight as you type.
 */
function straightQuotes(text: string): string {
  return text.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
}

/**
 * The body for a POST or PUT, typed as raw JSON, like the CRUD app's BodyEditor
 * (CRUDAPI/src/components/search/BodyEditor.tsx), and Postman's Body > raw > JSON.
 *
 * - "Use an example" fills in a body that works for this list.
 * - "Format" lines the JSON up, 2 spaces in.
 * - A warning shows while it isn't valid JSON. It can still be sent, to see the API's 400.
 */
export default function BodyEditor({ body, onBodyChange, example }: BodyEditorProps) {
  const problem = jsonProblem(body);
  const canFormat = body.trim() !== '' && problem === '';
  // The warning's id, so the box can point to it.
  const warningId = useId();

  // Web only: screen readers read the warning with the box, as its description.
  // React Native's types don't list aria-describedby, but React Native for Web supports it.
  const describedBy = (Platform.OS === 'web' && problem ? { 'aria-describedby': warningId } : {}) as TextInputProps;

  return (
    <View style={styles.editor}>
      <View style={styles.top}>
        <Text style={styles.label}>
          Body <Text style={styles.muted}>raw JSON</Text>
        </Text>
        <View style={styles.buttons}>
          {example ? (
            <SmallButton label="Use an example" onPress={() => onBodyChange(JSON.stringify(example, null, 2))} />
          ) : null}
          <SmallButton
            label="Format"
            disabled={!canFormat}
            onPress={() => onBodyChange(JSON.stringify(JSON.parse(body), null, 2))}
          />
        </View>
      </View>

      <TextInput
        multiline
        value={body}
        onChangeText={text => onBodyChange(straightQuotes(text))}
        aria-label="Body, raw JSON"
        placeholder={'{\n  "name": "Sunset"\n}'}
        placeholderTextColor="#6b6b6b"
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        spellCheck={false}
        // Android starts the text at the top of the box, like the other platforms.
        textAlignVertical="top"
        style={styles.input}
        {...describedBy}
      />

      {problem ? (
        <Text nativeID={warningId} style={styles.warning}>
          {`This isn't valid JSON yet (${problem}), so the API will answer 400.`}
        </Text>
      ) : null}
    </View>
  );
}

type SmallButtonProps = {
  label: string;
  onPress: () => void;
  /** Fades the button out, and turns it off. */
  disabled?: boolean;
};

/** A small button with a black line around it, like "Try again". It turns black while pressed. */
function SmallButton({ label, onPress, disabled = false }: SmallButtonProps) {
  return (
    <Pressable
      role="button"
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.buttonPressed, disabled && styles.disabled]}
    >
      {({ pressed }) => <Text style={[styles.buttonText, pressed && styles.buttonTextPressed]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  editor: {
    gap: 8,
  },
  // "Body raw JSON" on the left, and the buttons on the right. They wrap onto two lines on a small phone.
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    fontFamily: fonts.ui,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  muted: {
    fontWeight: '400',
    color: '#555555',
  },
  buttons: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  buttonPressed: {
    backgroundColor: colors.ink,
  },
  buttonText: {
    fontFamily: fonts.ui,
    fontSize: 14,
    color: colors.ink,
  },
  buttonTextPressed: {
    color: colors.paper,
  },
  // A button that's off fades out, like the page buttons.
  disabled: {
    opacity: 0.4,
  },
  // About 8 lines tall. A phone makes it taller as the JSON grows.
  // 16px keeps Safari on an iPhone from zooming in when it's tapped.
  input: {
    minHeight: 196,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
    fontFamily: fonts.code,
    fontSize: 16,
    lineHeight: 22,
    color: colors.ink,
  },
  warning: {
    fontFamily: fonts.text,
    fontSize: 14,
    lineHeight: 20,
    color: colors.warn,
  },
});
