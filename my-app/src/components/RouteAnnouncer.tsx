import { Platform, Text, View } from 'react-native';

import { visuallyHidden } from '@/utils/a11y';

type RouteAnnouncerProps = {
  /** The name of the page that just opened, like "Colors, page 2". */
  message: string;
};

/**
 * A route announcer for the web, like the one built into Next.js.
 *
 * It's a hidden live region: whenever its message changes, screen readers read the new one out
 * so you hear which page opened without the page reloading.
 * A phone doesn't need it, since it reads out a new screen by itself.
 */
export default function RouteAnnouncer({ message }: RouteAnnouncerProps) {
  if (Platform.OS !== 'web') return null;
  return (
    <View aria-live="polite" style={visuallyHidden}>
      <Text>{message}</Text>
    </View>
  );
}
