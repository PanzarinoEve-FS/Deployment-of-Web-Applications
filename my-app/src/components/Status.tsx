import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { useOffline } from '@/hooks/useOffline';

/**
 * A spinner with a message, like the CRUD app's LoadingScreen.
 * role="status" reads the message out. The spinner itself is hidden from screen readers,
 * since the message already says what's happening.
 */
export function Loading({ message }: { message: string }) {
  return (
    <View style={styles.loading} role="status" aria-live="polite">
      <ActivityIndicator aria-hidden size="large" color={colors.ink} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

type ErrorMessageProps = {
  /** What went wrong, in bold. */
  title: string;
  /** The details. */
  message: string;
  /** Shows a "Try again" button that calls this. */
  onRetry?: () => void;
};

/**
 * An error, like the CRUD app's Alert: a thin border with a thick red edge.
 * role="alert" reads it out as soon as it shows.
 * Its "Try again" button is off while the app is offline.
 */
export function ErrorMessage({ title, message, onRetry }: ErrorMessageProps) {
  const offline = useOffline();
  return (
    <View style={styles.alert} role="alert">
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{message}</Text>
      {onRetry ? (
        <Pressable
          role="button"
          aria-disabled={offline}
          disabled={offline}
          onPress={onRetry}
          style={({ pressed }) => [styles.button, pressed && styles.dark, offline && styles.disabled]}
        >
          {({ pressed }) => <Text style={[styles.buttonText, pressed && styles.darkText]}>Try again</Text>}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 48,
  },
  text: {
    fontFamily: fonts.text,
    fontSize: 16,
    lineHeight: 24,
    color: colors.ink,
  },
  alert: {
    alignItems: 'flex-start',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderColor: colors.ink,
    borderLeftColor: colors.bad,
  },
  title: {
    fontFamily: fonts.ui,
    fontSize: 16,
    fontWeight: '600',
    color: colors.ink,
  },
  button: {
    marginTop: 4,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  dark: {
    backgroundColor: colors.ink,
  },
  // A button that's off fades out, like the page buttons.
  disabled: {
    opacity: 0.4,
  },
  buttonText: {
    fontFamily: fonts.ui,
    fontSize: 15,
    color: colors.ink,
  },
  darkText: {
    color: colors.paper,
  },
});
