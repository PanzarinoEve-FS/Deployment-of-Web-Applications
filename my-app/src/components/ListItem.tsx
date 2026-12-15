import { useLinkProps } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { useOffline } from '@/hooks/useOffline';
import type { ListScreenName, RootStackParamList } from '@/navigation/routes';
import { markCurrent } from '@/utils/a11y';
import { closingKeyboard } from '@/utils/keyboard';

/**
 * One link in the header.
 * screen is the screen it opens, one of the Stack.Screens in App.tsx.
 */
export type ListItemData = {
  id: string;
  name: string;
  screen: ListScreenName;
};

type ListItemProps = {
  item: ListItemData;
  /** True for the link to the screen that's open. */
  active: boolean;
  /** The text size. ListContainer works it out so the name fits on one line. */
  fontSize: number;
  /** The narrowest the link can get while its name still fits. */
  minWidth?: number;
};

/** The space around each link. */
export const LINK_MARGIN = 3;
const BORDER = 1;
const PADDING = 4;
/** How much wider a link's box is than its name: the border and padding on both sides. */
export const BOX_SPACE = 2 * (BORDER + PADDING);

/**
 * One item in the header's list: a link to a list screen.
 * - Pressing it opens its screen on top of the stack (or its first page, if it's already open),
 *   and closes the keyboard if it's up.
 * - On the web it's an `<li>` with a real `<a href="/colors">` link inside.
 * - The link to the open screen is black, like the CRUD app's current page button,
 *   and screen readers hear "current page".
 * - While the app is offline it's off, like the buttons, since its list couldn't load.
 *   It has no address then, so the browser can't follow it either.
 */
export default function ListItem({ item, active, fontSize, minWidth }: ListItemProps) {
  const link = useLinkProps<RootStackParamList>({ screen: item.screen });
  const offline = useOffline();

  return (
    // flex: 1 gives every item an equal share of the row, like 1fr in CSS grid,
    // and minWidth stops it getting narrower than its name.
    <View role="listitem" style={[styles.item, { minWidth }]}>
      <Pressable
        {...(offline ? { role: link.role } : { ...link, onPress: closingKeyboard(link.onPress) })}
        {...markCurrent(active)}
        aria-disabled={offline}
        disabled={offline}
        style={[styles.link, offline && styles.disabled]}
      >
        {({ pressed }) => (
          <View style={[styles.box, (active || pressed) && styles.dark]}>
            <Text
              numberOfLines={1}
              style={[styles.name, { fontSize, lineHeight: Math.round(fontSize * 1.3) }, (active || pressed) && styles.darkName]}
            >
              {item.name}
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flex: 1,
    margin: LINK_MARGIN,
  },
  // Fills the item, so all four links are the same height.
  link: {
    flexGrow: 1,
  },
  // A link that's off fades out, like the page buttons.
  disabled: {
    opacity: 0.4,
  },
  box: {
    // Fills the link, so all four boxes are the same height.
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: PADDING,
    borderWidth: BORDER,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  dark: {
    backgroundColor: colors.ink,
  },
  name: {
    fontFamily: fonts.ui,
    fontWeight: '600',
    color: colors.ink,
    textAlign: 'center',
  },
  darkName: {
    color: colors.paper,
  },
});

/** The names' font, so ListContainer can measure them with the same one. */
export const nameStyle = styles.name;
