import { Alert } from 'react-native';

/**
 * Asks "Are you sure?" before something that can't be undone, like a delete.
 * Resolves to true when Delete is pressed.
 *
 * On a phone it's the system's own alert, with a red Delete button.
 * The web has its own copy of this file, confirm.web.ts.
 */
export function confirmDelete(title: string, message: string): Promise<boolean> {
  return new Promise(resolve => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
      ],
      // Android: tapping outside the alert closes it, which counts as Cancel.
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
