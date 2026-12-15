import { StackActions, useLinkProps } from '@react-navigation/native';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { useOffline } from '@/hooks/useOffline';
import type { FormParams, ListParams, RootStackParamList } from '@/navigation/routes';

type CardButtonProps = {
  label: string;
  onPress: () => void;
  /** True while it's busy, like while deleting. */
  disabled?: boolean;
  /** danger is red, for Delete. */
  tone?: 'danger';
  /** What screen readers say, like "Delete Sunset" instead of just "Delete". */
  accessibilityLabel?: string;
};

/**
 * A small button along the bottom of a card, like the CRUD app's CardButton.
 * It turns black (or red) while pressed, and it's off while the app is offline.
 */
export default function CardButton({
  label,
  onPress,
  disabled: busy = false,
  tone,
  accessibilityLabel,
}: CardButtonProps) {
  const disabled = useOffline() || busy;
  const danger = tone === 'danger';
  return (
    <Pressable
      role="button"
      aria-label={accessibilityLabel}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        danger && styles.danger,
        pressed && (danger ? styles.dangerDark : styles.dark),
        disabled && styles.disabled,
      ]}
    >
      {({ pressed }) => (
        <Text style={[styles.label, danger && styles.dangerLabel, pressed && styles.darkLabel]}>{label}</Text>
      )}
    </Pressable>
  );
}

/** The screens a card can link to, and their params. */
type CardTarget =
  { screen: 'Colors'; params: ListParams } | { screen: 'PalletteForm' | 'ColorForm'; params: FormParams };

type CardLinkProps = CardTarget & {
  label: string;
  /** What screen readers say, like "Edit Sunset" instead of just "Edit". */
  accessibilityLabel?: string;
};

/**
 * A card button that opens another screen, like Edit.
 * It looks like a CardButton, but on the web it's a real link, so it can open in a new tab.
 * The screen opens on top of the stack, so going back shows the list again.
 */
export function CardLink({ label, screen, params, accessibilityLabel }: CardLinkProps) {
  const offline = useOffline();
  const link = useLinkProps<RootStackParamList>({
    screen,
    params,
    action: StackActions.push(screen, params),
  } as Parameters<typeof useLinkProps<RootStackParamList>>[0]);

  return (
    <Pressable
      {...(offline ? { role: link.role } : link)}
      aria-label={accessibilityLabel}
      aria-disabled={offline}
      disabled={offline}
      style={({ pressed }) => [styles.button, pressed && styles.dark, offline && styles.disabled]}
    >
      {({ pressed }) => <Text style={[styles.label, pressed && styles.darkLabel]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 32px tall, so it's easy to tap on a phone.
  button: {
    minHeight: 32,
    justifyContent: 'center',
    paddingVertical: 2,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  dark: {
    backgroundColor: colors.ink,
  },
  danger: {
    borderColor: colors.bad,
  },
  dangerDark: {
    backgroundColor: colors.bad,
  },
  disabled: {
    opacity: 0.4,
  },
  label: {
    fontFamily: fonts.ui,
    fontSize: 13.6,
    color: colors.ink,
  },
  dangerLabel: {
    color: colors.bad,
  },
  darkLabel: {
    color: colors.paper,
  },
});
