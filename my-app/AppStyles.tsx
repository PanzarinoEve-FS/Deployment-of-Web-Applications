import { Platform, StyleSheet } from 'react-native';

import { colors, fonts } from '@/constants/theme';

/**
 * True on an iPhone or iPad.
 * Platform.OS is 'ios' there, and 'android' or 'web' everywhere else.
 */
export const isIOS = Platform.OS === 'ios';

/**
 * App.tsx's styles: the window, the open screen, and the status bar at the
 * bottom, which shows the platform and the internet connection.
 */
const styles = StyleSheet.create({
  // The whole window.
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  // The open screen fills the rest of the window and scrolls on its own.
  // No focus outline around it when "Skip to main content" moves the focus here.
  screen: {
    flex: 1,
    outlineWidth: 0,
  },
  screenContent: {
    backgroundColor: colors.paper,
  },

  // The status bar: the platform on the left, the connection on the right.
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.ink,
    backgroundColor: colors.paper,
    // Conditional styles for iOS and Android: a shadow above the bar.
    // iOS uses the shadow styles, and Android uses elevation.
    // The web keeps just the black line, like the CRUD app.
    ...Platform.select({
      ios: {
        shadowColor: colors.ink,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
      android: {
        elevation: 8,
      },
      default: {},
    }),
  },
  // The platform's name in a box: rounded on iOS, square on Android and the web.
  platform: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: colors.ink,
    borderRadius: isIOS ? 10 : 0,
  },
  statusText: {
    fontFamily: fonts.ui,
    fontSize: 13,
    // iPhone text looks best a little bolder at this size.
    fontWeight: isIOS ? '600' : '400',
    color: colors.ink,
  },

  // Conditional styles for the connection.
  // Online: the word "Online" in green.
  online: {
    color: colors.ok,
  },
  // Offline: the whole bar turns red with white text, since nothing can load.
  statusBarOffline: {
    backgroundColor: colors.bad,
    borderTopColor: colors.bad,
  },
  platformOffline: {
    borderColor: colors.paper,
  },
  offline: {
    color: colors.paper,
  },
});

export default styles;
