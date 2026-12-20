import { DefaultTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNetworkState } from 'expo-network';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
// React Native's own SafeAreaView is deprecated, so this library's is used instead.
// It works on iPhone and Android, inside a SafeAreaProvider.
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { AuthProvider } from '@/auth/AuthProvider';
import { requireLogin } from '@/auth/RequireLogin';
import Header from '@/components/Header';
import RouteAnnouncer from '@/components/RouteAnnouncer';
import SkipLink from '@/components/SkipLink';
import { API_URL } from '@/constants/api';
import { colors } from '@/constants/theme';
import { ChangesProvider } from '@/hooks/useChanges';
import { OfflineContext } from '@/hooks/useOffline';
import { focusHeading } from '@/navigation/focus';
import { linking } from '@/navigation/linking';
import {
  currentScreen,
  navigationRef,
  PAGES,
  screenTitle,
  type RootStackParamList,
  type ScreenName,
} from '@/navigation/routes';
import ColorFormScreen from '@/screens/ColorFormScreen';
import ColorsScreen from '@/screens/ColorsScreen';
import GeoDataScreen from '@/screens/GeoDataScreen';
import HomeScreen from '@/screens/HomeScreen';
import LoginScreen from '@/screens/LoginScreen';
import PalletteFormScreen from '@/screens/PalletteFormScreen';
import PallettesScreen from '@/screens/PallettesScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import RegisterScreen from '@/screens/RegisterScreen';
import UsersScreen from '@/screens/UsersScreen';

import styles, { isIOS } from './AppStyles';

/**
 * A stack navigator: each new screen opens on top of the last one.
 * Going back (the browser's back button, Android's, or a swipe on an iPhone) shows the one underneath.
 */
const Stack = createNativeStackNavigator<RootStackParamList>();

/** React Navigation's default look, with a white background behind every screen. */
const theme: Theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.paper } };

/** The platform's name for the status bar: iOS, Android or Web. */
const PLATFORM_NAME = isIOS ? 'iOS' : Platform.OS === 'android' ? 'Android' : 'Web';

/** What the status bar says while the app is offline. */
const OFFLINE_TEXT = 'Offline: buttons are off';

export default function App() {
  // Check that the API answers, once when the app opens.
  // useEffect with [] runs this once, not on every render.
  useEffect(() => {
    fetch(API_URL)
      .then(res => {
        if (!res.ok) throw new Error(`The API answered ${res.status}`);
        return res.json();
      })
      .then(data => console.log({ data }))
      .catch(error => console.error('Could not reach the API:', error));
  }, []);

  // The screen that's open, so the header can mark its link.
  const [current, setCurrent] = useState<ScreenName>();
  // What the route announcer last read out, like "Colors, page 2" (web only).
  const [announcement, setAnnouncement] = useState('');
  // The route that was open before, to tell a new screen from a new page of the same one.
  const lastRoute = useRef<string | undefined>(undefined);
  // The <main> element, where "Skip to main content" moves the focus.
  const mainRef = useRef<ComponentRef<typeof View>>(null);

  const onReady = () => {
    setCurrent(currentScreen());
    lastRoute.current = navigationRef.getCurrentRoute()?.key;
  };

  // Runs after every move to another screen or page (but not when the app first opens).
  const onStateChange = () => {
    setCurrent(currentScreen());
    const route = navigationRef.getCurrentRoute();
    const sameScreen = route?.key === lastRoute.current;
    lastRoute.current = route?.key;
    if (!route) return;

    if (Platform.OS === 'web') {
      // Say the new page's name, and move the focus to its heading.
      setAnnouncement(screenTitle(route));
      focusHeading(route.key);
    } else if (sameScreen) {
      // A phone reads out a new screen by itself, but not a new page of the same list.
      AccessibilityInfo.announceForAccessibility(screenTitle(route));
    }
  };

  // Is the app online? This updates whenever the connection changes.
  // While it's still checking, isConnected is undefined, which doesn't count as offline.
  const network = useNetworkState();
  const checking = network.isConnected === undefined;
  const offline = network.isConnected === false || network.isInternetReachable === false;

  // iPhones have no live regions, so a change in the connection is read out from here.
  // (The status bar's role="status" does it on the web, and aria-live on Android.)
  const wasOffline = useRef(offline);
  useEffect(() => {
    if (checking) return;
    if (isIOS && offline !== wasOffline.current) {
      AccessibilityInfo.announceForAccessibility(offline ? OFFLINE_TEXT : 'Online');
    }
    wasOffline.current = offline;
  }, [offline, checking]);

  return (
    <SafeAreaProvider>
      {/* Lets every button know when the app is offline, so it can turn itself off. */}
      <OfflineContext value={offline}>
        {/* The messages and reloads after a save, and who's logged in.
            Changes goes outside, so a new, changed or deleted account reloads the lists too. */}
        <ChangesProvider>
          <AuthProvider>
            <NavigationContainer
              ref={navigationRef}
              linking={linking}
              theme={theme}
              // The browser tab's title, like "Colors, page 2 · Eve Panzarino".
              documentTitle={{ formatter: (_options, route) => `${screenTitle(route)} · Eve Panzarino` }}
              onReady={onReady}
              onStateChange={onStateChange}
            >
              {/* On a phone, the app gets shorter while the keyboard is up, so a form's fields can scroll above it.
              It's the outermost box, at the top of the screen, so it can tell how much the keyboard covers. */}
              <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
                {/* Keeps everything clear of the notch, the status bar and the home bar. */}
                <SafeAreaView style={styles.container}>
                  {/* Web only: the first thing the Tab key reaches. */}
                  <SkipLink onPress={() => mainRef.current?.focus()} />

                  {/* <header>, with the name and the links to the lists. */}
                  <Header current={current} />

                  {/* <main>: the open screen shows here, under the header.
                headerShown: false hides the stack's own title bar, since the header replaces it. */}
                  <View
                    ref={mainRef}
                    id="main"
                    role="main"
                    tabIndex={Platform.OS === 'web' ? -1 : undefined}
                    style={styles.screen}
                  >
                    <Stack.Navigator
                      initialRouteName="Home"
                      screenOptions={{ headerShown: false, contentStyle: styles.screenContent }}
                    >
                      <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'CRUD API' }} />
                      <Stack.Screen name="GeoData" component={GeoDataScreen} options={{ title: PAGES.GeoData.title }} />
                      {/* The account screens. */}
                      <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Log in' }} />
                      <Stack.Screen
                        name="Register"
                        component={RegisterScreen}
                        options={{ title: 'Create an account' }}
                      />
                      {/* The screens that need a login (4.9): each user's own pallettes and colors,
                          the users, the forms and Profile. A guest goes to Log in first, and comes back after. */}
                      <Stack.Group screenLayout={requireLogin}>
                        <Stack.Screen name="Colors" component={ColorsScreen} options={{ title: PAGES.Colors.title }} />
                        <Stack.Screen
                          name="Pallettes"
                          component={PallettesScreen}
                          options={{ title: PAGES.Pallettes.title }}
                        />
                        <Stack.Screen name="Users" component={UsersScreen} options={{ title: PAGES.Users.title }} />
                        {/* The forms to add or change a pallette or a color. */}
                        <Stack.Screen name="PalletteForm" component={PalletteFormScreen} />
                        <Stack.Screen name="ColorForm" component={ColorFormScreen} />
                        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
                      </Stack.Group>
                    </Stack.Navigator>
                  </View>

                  {/* <footer>: the status bar, with the platform and whether the app is online.
                Its conditional styles are in AppStyles.tsx. */}
                  <View role="contentinfo" style={[styles.statusBar, offline && styles.statusBarOffline]}>
                    <View style={[styles.platform, offline && styles.platformOffline]}>
                      <Text style={[styles.statusText, offline && styles.offline]}>{PLATFORM_NAME}</Text>
                    </View>
                    {/* role="status" reads out each change, like going offline. */}
                    <View role="status" aria-live="polite">
                      <Text style={[styles.statusText, offline ? styles.offline : !checking && styles.online]}>
                        {offline ? OFFLINE_TEXT : checking ? 'Checking the connection…' : 'Online'}
                      </Text>
                    </View>
                  </View>

                  {/* Web only: reads out the name of each page that opens. */}
                  <RouteAnnouncer message={announcement} />
                </SafeAreaView>
              </KeyboardAvoidingView>
              <StatusBar style="auto" />
            </NavigationContainer>
          </AuthProvider>
        </ChangesProvider>
      </OfflineContext>
    </SafeAreaProvider>
  );
}
