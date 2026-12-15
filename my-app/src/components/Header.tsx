import { CommonActions, StackActions, useLinkProps } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import ListContainer from '@/components/ListContainer';
import type { ListItemData } from '@/components/ListItem';
import { colors, fonts } from '@/constants/theme';
import type { RootStackParamList, ScreenName } from '@/navigation/routes';
import { markCurrent } from '@/utils/a11y';
import { closingKeyboard } from '@/utils/keyboard';

/** The header's links: one for each list the CRUD API serves. */
const NAV_LINKS: ListItemData[] = [
  { id: '1', name: 'Colors', screen: 'Colors' },
  { id: '2', name: 'Color Pallettes', screen: 'Pallettes' },
  { id: '3', name: 'Users', screen: 'Users' },
  { id: '4', name: 'Geo Data', screen: 'GeoData' },
];

type HeaderProps = {
  /** The screen that's open, so its link can be marked. */
  current?: ScreenName;
};

/** A form marks the link to its list, since that's where it goes back to. */
const FORM_LISTS: Partial<Record<ScreenName, ScreenName>> = { PalletteForm: 'Pallettes', ColorForm: 'Colors' };

/**
 * The header bar: the name on top, and the links in four equal columns below.
 * It stays at the top while the screens open underneath it.
 * On the right of the name: Log in, or Profile once you're logged in, like the CRUD app's navbar.
 *
 * On the web it's a `<header>` with a `<nav>` inside, so screen readers can jump straight to the links.
 */
export default function Header({ current }: HeaderProps) {
  // The name goes back down the stack to Home, like the app name in the CRUD app's navbar.
  // On the web it's a link to /.
  const home = useLinkProps<RootStackParamList>({ screen: 'Home', action: StackActions.popTo('Home') });

  return (
    <View role="banner" style={styles.header}>
      <View style={styles.top}>
        {/* A link, not a heading: each screen has its own heading (<h1>). */}
        <Pressable {...home} onPress={closingKeyboard(home.onPress)} style={styles.home}>
          <Text style={styles.name}>Eve Panzarino</Text>
        </Pressable>
        <View role="navigation" aria-label="Account" style={styles.account}>
          <AccountLink current={current} />
        </View>
      </View>
      <View role="navigation" aria-label="Lists" style={styles.nav}>
        <ListContainer data={NAV_LINKS} current={(current && FORM_LISTS[current]) ?? current} />
      </View>
    </View>
  );
}

/**
 * "Log in" while logged out, and "Profile" while logged in.
 * Nothing shows while a saved login is still being checked, like the CRUD app.
 */
function AccountLink({ current }: { current?: ScreenName }) {
  const { status } = useAuth();
  const screen = status === 'authenticated' ? 'Profile' : 'Login';
  // navigate opens it on top. If it's already the open screen, merge keeps that screen's params,
  // so Log in still goes to Profile afterwards when Profile sent you there.
  const link = useLinkProps<RootStackParamList>({
    screen,
    action: CommonActions.navigate(screen, undefined, { merge: true }),
  });
  if (status === 'checking') return null;

  const active = screen === 'Profile' ? current === 'Profile' : current === 'Login' || current === 'Register';
  return (
    <Pressable
      {...link}
      onPress={closingKeyboard(link.onPress)}
      {...markCurrent(active)}
      // The box is small, so a phone also takes a tap just around it.
      hitSlop={8}
    >
      {({ pressed }) => (
        <View style={[styles.accountBox, (active || pressed) && styles.dark]}>
          <Text style={[styles.accountText, (active || pressed) && styles.darkText]}>
            {screen === 'Profile' ? 'Profile' : 'Log in'}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Like the CRUD app's navbar: white, with a thin black line under it.
  header: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 5,
    backgroundColor: colors.paper,
    borderBottomWidth: 1,
    borderBottomColor: colors.ink,
  },
  // The name in the middle, and the account link on the right.
  top: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  home: {
    paddingHorizontal: 4,
  },
  account: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 3,
    justifyContent: 'center',
  },
  accountBox: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  accountText: {
    fontFamily: fonts.ui,
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  dark: {
    backgroundColor: colors.ink,
  },
  darkText: {
    color: colors.paper,
  },
  // The heading font, bold, at 20px.
  name: {
    fontFamily: fonts.ui,
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.ink,
  },
  nav: {
    alignSelf: 'stretch',
  },
});
