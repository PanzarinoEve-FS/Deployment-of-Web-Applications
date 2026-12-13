---
title: "React Native App for iPhone, Android and the Web"
date: 2026-12-12 21:00:00 -0500
categories: blog
---

<figure class="phone-shot">
  <img src="{{ "/assets/images/react-native-colors-online.png" | relative_url }}" alt="My React Native app at phone size. Under my name are four list buttons, then a search bar that reads GET .../api/colors?page=1&limit=12 with a black search button at the end, then a card for the color Red. A bar at the bottom says Web and Online." width="780" height="1688">
  <figcaption>The web version of my app, at phone size.</figcaption>
</figure>

This week I made a phone app for my CRUD API with React Native. It shows the same colors, color pallettes, users and geo data as my MERN app, from the same API on Heroku.

The web version is live next to this blog:
<https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/my-app/>

## React, but not HTML

React Native uses React components, state and hooks, like my Next.js apps. The difference is what the components draw. There's no `<div>` or `<p>`. Instead there's `<View>`, `<Text>`, `<Pressable>` and `<TextInput>`, and React Native turns them into iPhone and Android views. On the web, a library called React Native for Web turns the same components into HTML.

Styles are JavaScript objects made with `StyleSheet.create`, and every `View` is a flexbox. There's no CSS grid, so my card grid works out how many columns fit from the screen's width and hands that to a `FlatList`.

## Expo does the hard parts

<figure class="phone-shot">
  <img src="{{ "/assets/images/react-native-expo-go-android.png" | relative_url }}" alt="My app running in Expo Go on an Android phone. The Color Pallettes button is selected, the search bar reads GET .../api/pallettes?page=1&limit=12, and a card shows the Shades of Black & White pallette with 15 color swatches. The bar at the bottom says Android in a square box and Online." width="780" height="1690" loading="lazy">
  <figcaption>The same app in Expo Go on my Android phone.</figcaption>
</figure>

I made the app with Expo. `npx expo start` starts a server and shows a QR code. Scan it with the Expo Go app, and the app opens on the phone. Every time I save a file, it reloads there reactively bum dum shing.

Expo builds the web version too. `npx expo export --platform web` makes a folder of plain files, and my GitHub Actions workflow publishes it on GitHub Pages under `/my-app/`.

One rule I learned: add packages with `npx expo install`, not `npm install`. It picks the version that matches my Expo SDK (58), so the app still opens in Expo Go.

## Screens in a stack

Each list is its own screen in a stack navigator from React Navigation:

{% raw %}
```tsx
<Stack.Navigator initialRouteName="Home" screenOptions={{ headerShown: false }}>
  <Stack.Screen name="Home" component={HomeScreen} />
  <Stack.Screen name="Colors" component={ColorsScreen} />
  <Stack.Screen name="Users" component={UsersScreen} />
</Stack.Navigator>
```
{% endraw %}

A search opens its results on a new screen, on top of the stack. The phone's back button (or a swipe on an iPhone) goes back to the one underneath. On the web, every screen gets its own address, like `/my-app/colors?sort=-name`, so the browser's back button works too.

## Checking the platform

`Platform.OS` says where the app is running: `'ios'`, `'android'` or `'web'`. My `AppStyles.tsx` uses it to give each platform the right look:

```tsx
export const isIOS = Platform.OS === 'ios';

statusBar: {
  borderTopWidth: 1,
  ...Platform.select({
    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.15, shadowRadius: 4 },
    android: { elevation: 8 },
    default: {},
  }),
},
```

iPhones and Android phones draw shadows in different ways. iOS uses the shadow styles, Android uses `elevation`, and the web keeps a plain black line. The bar at the bottom of the app also shows the platform's name, in a box that's rounded on an iPhone and square everywhere else.

## Checking the internet connection

<figure class="phone-shot">
  <img src="{{ "/assets/images/react-native-colors-offline.png" | relative_url }}" alt="The same screen offline. The list buttons and the search button are faded, a red message says Search is off until I'm back online, and the bar at the bottom is red and says Offline: buttons are off." width="780" height="1688">
  <figcaption>Offline, the buttons turn off.</figcaption>
</figure>

Everything in the app comes from my API, so it needs the internet. The `expo-network` package has a hook that keeps track of the connection:

```tsx
const network = useNetworkState();
const offline = network.isConnected === false || network.isInternetReachable === false;
```

When the connection drops, the bar at the bottom turns red, and every button turns off and fades out: Search, the page buttons, Try again, Save and the four list buttons in the header. `App.tsx` passes `offline` down with React context, so each button can check it without a prop going through every screen.

On the web, the hook listens for the browser's own `online` and `offline` events. That made it easy to test, since Chrome's DevTools can switch a page offline.

## A bug that only happened on the web

I told my lists to put the keyboard away when you drag them, with `keyboardDismissMode="on-drag"`. On a phone, that only happens when your finger drags the list. On the web, React Native for Web treats every scroll as a drag. So when you clicked the search box and the browser scrolled to it, the box lost the cursor right away, and you couldn't type.

The fix was another platform check:

```tsx
keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
```

## One icon, not a whole library

The magnifying glass on the search button is Font Awesome's search icon ([Font Awesome Free](https://fontawesome.com/license/free), CC BY 4.0). Instead of installing an icon library, I downloaded just that one SVG file into my repo. On the web, the site serves it like any other file, at `my-app/icons/search.svg`. A phone app has no website to load it from, so there the same file is built into the app. A package called `expo-image` draws it on all three platforms.

## What I took away

- **One codebase isn't one platform.** The same code runs everywhere, but each platform behaves a little differently, so test on all of them.
- **Expo makes the phone part easy.** Expo Go runs the app on a real phone without Xcode or Android Studio.
- **Plan for being offline.** Phones lose their connection all the time, so the app should say so and turn off what can't work.
