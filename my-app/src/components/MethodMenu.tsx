import { useRef, useState, type ComponentRef } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type KeyDownEvent,
  type PressableProps,
  type Role,
  type ViewStyle,
} from 'react-native';

import { METHODS, type Method } from '@/constants/api';
import { colors, fonts, methodColors } from '@/constants/theme';

type MethodMenuProps = {
  /** The method the query bar sends now. */
  method: Method;
  /** Called with the method picked from the menu. */
  onChange: (method: Method) => void;
};

/** Where the button was when the menu opened, and how wide the window was then. */
type Anchor = { x: number; y: number; width: number; height: number; windowWidth: number };

/** How tall each item in the menu is. 44 is easy to tap. */
const ITEM_HEIGHT = 44;
/** How tall the whole menu is: the four items, and its line on the top and bottom. */
const MENU_HEIGHT = METHODS.length * ITEM_HEIGHT + 2;

/**
 * What screen readers call the menu and its items.
 * - Web: a "menu" of "menuitemradio"s, like a menu button's (WAI-ARIA).
 * - Phones: a radio group, so each method is read out as a radio button, checked or not.
 *   Phones don't have menuitemradio, and React Native's types don't list it.
 */
const MENU_ROLE: Role = Platform.OS === 'web' ? 'menu' : 'radiogroup';
const ITEM_ROLE = (Platform.OS === 'web' ? 'menuitemradio' : 'radio') as Role;

/**
 * Web only: tells screen readers the button opens a menu.
 * React Native's types don't list aria-haspopup, but React Native for Web supports it.
 */
const OPENS_MENU = (Platform.OS === 'web' ? { 'aria-haspopup': 'menu' } : {}) as PressableProps;

/** Web only: names the box the menu opens in. */
const BOX_NAME = Platform.OS === 'web' ? { 'aria-label': 'Method' } : {};

/**
 * The method button at the start of the query bar, and the menu it opens.
 *
 * The button shows the method in its color, like GET in green, and is only as wide as it needs to be.
 * Press it and a menu drops down right under it, with all four methods:
 * GET in green, POST in yellow, PUT in blue and DELETE in orange.
 * The method in use is shaded grey when the menu opens.
 *
 * Closing the menu without picking:
 * - Anywhere outside it (a tap or a click).
 * - Escape on a keyboard, or Back on Android.
 * - The two-finger scrub with VoiceOver on an iPhone.
 *
 * With a keyboard on the web, it works like a menu button (WAI-ARIA):
 * - Enter, Space, or the up or down arrow opens it, with the focus on the method in use.
 * - The up and down arrows, Home and End move through it.
 * - A letter goes to the next method that starts with it (P goes to POST, then PUT).
 * - Enter or Space picks a method. Escape or Tab closes it.
 * - Either way, the focus goes back to the button.
 */
export default function MethodMenu({ method, onChange }: MethodMenuProps) {
  const size = useWindowDimensions();
  const button = useRef<ComponentRef<typeof Pressable>>(null);
  const items = useRef<(ComponentRef<typeof Pressable> | null)[]>([]);
  // null while the menu is closed.
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  // The item you're on: the one with the focus, or the one under the mouse.
  const [active, setActive] = useState(0);

  // The menu closes if the window gets wider or narrower, since the button might have moved.
  // Not when only its height changes, like when a phone's keyboard goes away as the menu opens.
  const open = anchor !== null && anchor.windowWidth === size.width;

  const openMenu = () => {
    // Hides the keyboard, so it doesn't cover the menu.
    Keyboard.dismiss();
    // Finds where the button is on the screen, so the menu can go right under it.
    button.current?.measureInWindow((x, y, width, height) => {
      setActive(METHODS.indexOf(method));
      setAnchor({ x, y, width, height, windowWidth: size.width });
    });
  };

  const close = () => setAnchor(null);

  // Web: once the menu has closed, the focus goes back to the button.
  // (The Modal tries to do this too, but it can lose track if the mouse moves the focus as the menu opens.)
  const onClosed = () => {
    if (Platform.OS === 'web') button.current?.focus();
  };

  const choose = (next: Method) => {
    close();
    onChange(next);
  };

  // Moves to an item, wrapping around at the ends. On the web, that item gets the focus.
  const goTo = (index: number) => {
    const next = (index + METHODS.length) % METHODS.length;
    setActive(next);
    if (Platform.OS === 'web') items.current[next]?.focus();
  };

  // The down and up arrows open the menu too.
  const onButtonKeyDown = (event: KeyDownEvent) => {
    const { key } = event.nativeEvent;
    if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
    event.preventDefault();
    openMenu();
  };

  // The keys in the menu. Enter is already a press, and Escape is handled by the Modal.
  const onItemKeyDown = (index: number, event: KeyDownEvent) => {
    const { key, ctrlKey, metaKey, altKey } = event.nativeEvent;
    if (key === 'ArrowDown') goTo(index + 1);
    else if (key === 'ArrowUp') goTo(index - 1);
    else if (key === 'Home') goTo(0);
    else if (key === 'End') goTo(METHODS.length - 1);
    // Space only presses buttons, and these are menu items, so it's handled here.
    else if (key === ' ') choose(METHODS[index]);
    else if (key === 'Tab') close();
    else if (/^[a-z]$/i.test(key) && !ctrlKey && !metaKey && !altKey) {
      // The next method after this one that starts with the letter, wrapping around.
      // Not with Ctrl, Cmd or Alt held, so shortcuts like Cmd+P still work.
      const next = METHODS.map((_, step) => (index + step + 1) % METHODS.length).find(item =>
        METHODS[item].startsWith(key.toUpperCase()),
      );
      if (next === undefined) return;
      goTo(next);
    } else return;
    // Keeps the page from scrolling (arrows and Space), and the focus from moving on (Tab).
    event.preventDefault();
  };

  return (
    <>
      {/* Read out like "Method: GET, button, collapsed". */}
      <Pressable
        ref={button}
        role="button"
        aria-label={`Method: ${method}`}
        aria-expanded={open}
        {...OPENS_MENU}
        onPress={openMenu}
        onKeyDown={onButtonKeyDown}
        style={({ pressed }) => [styles.button, (pressed || open) && styles.buttonOpen]}
      >
        <Text style={[styles.method, { color: methodColors[method] }]}>{method}</Text>
        {/* A small arrow, made from two sides of a square. It points up while the menu is open. */}
        <View aria-hidden style={[styles.arrow, open && styles.arrowUp]} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="none"
        onRequestClose={close}
        onShow={() => goTo(METHODS.indexOf(method))}
        onDismiss={onClosed}
        // No statusBarTranslucent here, on purpose. On Android, React Native already starts the Modal
        // at the same top edge that measureInWindow counts from: the top of the screen when the app
        // draws behind the status bar, or just below the status bar when it doesn't.
        // Turning it on would lift the menu up over the button, by the status bar's height, on some phones.
        {...BOX_NAME}
      >
        {/* The rest of the screen. A tap or click on it closes the menu.
            Screen readers skip it: they close the menu with Escape, Back, or the scrub. */}
        <Pressable aria-hidden tabIndex={-1} onPress={close} style={StyleSheet.absoluteFill} />

        <View
          role={MENU_ROLE}
          aria-label="Method"
          onAccessibilityEscape={close}
          style={[styles.menu, anchor && placeMenu(anchor, size.height)]}
        >
          {METHODS.map((item, index) => {
            const checked = item === method;
            return (
              <Pressable
                key={item}
                ref={node => {
                  items.current[index] = node;
                }}
                role={ITEM_ROLE}
                aria-checked={checked}
                // Only the item you're on can be reached with Tab, so the menu is one stop, like any menu.
                tabIndex={index === active ? 0 : -1}
                onPress={() => choose(item)}
                // The item under the mouse gets the focus, but only when the mouse really moves.
                // A menu that opens under a mouse that's sitting still keeps the focus where it put it.
                onPointerMove={event => {
                  if (event.nativeEvent.pointerType === 'mouse' && index !== active) goTo(index);
                }}
                onKeyDown={event => onItemKeyDown(index, event)}
                // Grey for the item you're on. When the menu opens, that's the method in use.
                style={({ pressed }) => [styles.item, (pressed || index === active) && styles.itemActive]}
              >
                <Text style={[styles.method, { color: methodColors[item] }]}>{item}</Text>
              </Pressable>
            );
          })}
        </View>
      </Modal>
    </>
  );
}

/**
 * Where the menu goes: right under the button, at least as wide as it,
 * with its top line over the bar's bottom line, and its left line over the bar's left line.
 * The methods in it then start right under the method on the button.
 * If there isn't room under the button, it opens above it instead.
 */
function placeMenu(anchor: Anchor, windowHeight: number): ViewStyle {
  const below = anchor.y + anchor.height;
  return {
    top: below + MENU_HEIGHT <= windowHeight ? below : Math.max(0, anchor.y - MENU_HEIGHT),
    left: anchor.x - 1,
    minWidth: anchor.width + 2,
  };
}

const styles = StyleSheet.create({
  // Fills the bar's height, with a line on its right. Only as wide as the method and the arrow.
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    borderRightWidth: 1,
    borderRightColor: colors.ink,
  },
  buttonOpen: {
    backgroundColor: colors.highlight,
  },
  method: {
    fontFamily: fonts.code,
    fontSize: 15,
    fontWeight: '700',
  },
  // The right and bottom sides of a small square, turned to point down.
  arrow: {
    width: 7,
    height: 7,
    marginTop: -4,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.ink,
    transform: [{ rotate: '45deg' }],
  },
  arrowUp: {
    marginTop: 4,
    transform: [{ rotate: '-135deg' }],
  },
  // White, with a black line like the bar's, and a soft shadow so it stands out from the page.
  menu: {
    position: 'absolute',
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.ink,
    boxShadow: '0 6px 16px rgba(0, 0, 0, 0.18)',
  },
  // The same 10 on the left as the button, so each method lines up under the one on the button.
  item: {
    justifyContent: 'center',
    minHeight: ITEM_HEIGHT,
    paddingHorizontal: 10,
  },
  itemActive: {
    backgroundColor: colors.highlight,
  },
});
