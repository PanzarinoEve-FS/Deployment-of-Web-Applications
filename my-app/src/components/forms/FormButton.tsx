import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { useOffline } from '@/hooks/useOffline';

type FormButtonProps = {
  label: string;
  onPress: () => void;
  /**
   * - primary: solid black, for the main action, like Save.
   * - secondary: white with a black line, like Cancel.
   * - danger: red, for Delete.
   */
  variant?: 'primary' | 'secondary' | 'danger';
  /** True while it's busy, like while saving. */
  disabled?: boolean;
  /** What screen readers say, when the label alone isn't enough. */
  accessibilityLabel?: string;
  /**
   * False for a button that works offline too, like Cancel.
   * Every other button turns off while the app is offline, since it needs the API.
   */
  needsInternet?: boolean;
};

/**
 * A big button for a form, like the CRUD app's .button.
 * It turns the other way round while pressed (white on black, or black on white).
 */
export default function FormButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  accessibilityLabel,
  needsInternet = true,
}: FormButtonProps) {
  const offline = useOffline();
  const off = disabled || (needsInternet && offline);
  const look = variants[variant];

  return (
    <Pressable
      role="button"
      aria-label={accessibilityLabel}
      aria-disabled={off}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed ? look.pressed : look.button, off && styles.off]}
    >
      {({ pressed }) => <Text style={[styles.label, pressed ? look.pressedText : look.text]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 44px tall: big enough to tap on a phone.
  button: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderWidth: 1,
  },
  off: {
    opacity: 0.4,
  },
  label: {
    fontFamily: fonts.ui,
    fontSize: 16,
    fontWeight: '600',
  },
});

/** The colors for each kind of button, and how it looks while pressed. */
const variants = {
  primary: StyleSheet.create({
    button: { backgroundColor: colors.ink, borderColor: colors.ink },
    pressed: { backgroundColor: colors.paper, borderColor: colors.ink },
    text: { color: colors.paper },
    pressedText: { color: colors.ink },
  }),
  secondary: StyleSheet.create({
    button: { backgroundColor: colors.paper, borderColor: colors.ink },
    pressed: { backgroundColor: colors.ink, borderColor: colors.ink },
    text: { color: colors.ink },
    pressedText: { color: colors.paper },
  }),
  danger: StyleSheet.create({
    button: { backgroundColor: colors.paper, borderColor: colors.bad },
    pressed: { backgroundColor: colors.bad, borderColor: colors.bad },
    text: { color: colors.bad },
    pressedText: { color: colors.paper },
  }),
};
