import { StackActions, useIsFocused, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect, type ReactElement } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { Loading } from '@/components/Status';
import type { LoginFrom, ProtectedScreenName, RootStackParamList } from '@/navigation/routes';

/**
 * Wraps the screens that need a login (4.9), like the CRUD app's RequireAuth.
 * - Logged in: the screen shows, and its requests send the login token.
 * - A guest: Log in takes this screen's place, and opens it again (with the same params) once it works.
 * - While a saved login is still being checked: a spinner, so nothing loads as a guest first.
 *
 * Only the screen on top goes to Log in. A screen under it shows the spinner instead,
 * so nothing from the last login stays on it, and it goes to Log in when it's shown again.
 */
export default function RequireLogin({ children }: { children: ReactElement }) {
  const { status } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, ProtectedScreenName>>();
  const focused = useIsFocused();

  useEffect(() => {
    if (status !== 'guest' || !focused) return;
    const from = { screen: route.name, params: route.params } as LoginFrom;
    navigation.dispatch(StackActions.replace('Login', { from }));
  }, [status, focused, navigation, route.name, route.params]);

  if (status !== 'authenticated') return <Loading message="Checking your login…" />;
  return children;
}

/** For screenLayout in App.tsx: puts RequireLogin around each screen in the group. */
export function requireLogin({ children }: { children: ReactElement }) {
  return <RequireLogin>{children}</RequireLogin>;
}
