import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { useOffline } from '@/hooks/useOffline';

type CardButtonProps = {
  label: string;
  onPress: () => void;
  /** True while it's busy, like while saving. */
  disabled?: boolean;
};

/**
 * A small button along the bottom of a card, like the CRUD app's CardButton.
 * It turns black while pressed, and it's off while the app is offline.
 */
export default function CardButton({ label, onPress, disabled: busy = false }: CardButtonProps) {
  const disabled = useOffline() || busy;
  return (
    <Pressable
      role="button"
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.dark, disabled && styles.disabled]}
    >
      {({ pressed }) => <Text style={[styles.label, pressed && styles.darkLabel]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: 2,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  dark: {
    backgroundColor: colors.ink,
  },
  disabled: {
    opacity: 0.4,
  },
  label: {
    fontFamily: fonts.ui,
    fontSize: 13.6,
    color: colors.ink,
  },
  darkLabel: {
    color: colors.paper,
  },
});
