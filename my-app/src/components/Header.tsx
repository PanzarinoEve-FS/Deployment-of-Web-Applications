import { StackActions, useLinkProps } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ListContainer from '@/components/ListContainer';
import type { ListItemData } from '@/components/ListItem';
import { colors, fonts } from '@/constants/theme';
import type { RootStackParamList, ScreenName } from '@/navigation/routes';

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

/**
 * The header bar: the name on top, and the links in four equal columns below.
 * It stays at the top while the screens open underneath it.
 *
 * On the web it's a `<header>` with a `<nav>` inside, so screen readers can jump straight to the links.
 */
export default function Header({ current }: HeaderProps) {
  // The name goes back down the stack to Home, like the app name in the CRUD app's navbar.
  // On the web it's a link to /.
  const home = useLinkProps<RootStackParamList>({ screen: 'Home', action: StackActions.popTo('Home') });

  return (
    <View role="banner" style={styles.header}>
      {/* A link, not a heading: each screen has its own heading (<h1>). */}
      <Pressable {...home} style={styles.home}>
        <Text style={styles.name}>Eve Panzarino</Text>
      </Pressable>
      <View role="navigation" aria-label="Lists" style={styles.nav}>
        <ListContainer data={NAV_LINKS} current={current} />
      </View>
    </View>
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
  home: {
    paddingHorizontal: 4,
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
