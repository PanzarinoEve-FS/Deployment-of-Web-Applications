import { Keyboard } from 'react-native';

/**
 * A link's onPress that closes the keyboard first, so one tap closes it and opens the screen.
 * Opening a screen doesn't close the keyboard by itself.
 */
export function closingKeyboard<E>(onPress: (event: E) => void): (event: E) => void {
  return event => {
    Keyboard.dismiss();
    onPress(event);
  };
}
