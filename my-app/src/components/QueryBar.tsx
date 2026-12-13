import { StackActions, useNavigation } from '@react-navigation/native';
import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import BodyEditor from '@/components/BodyEditor';
import MethodMenu from '@/components/MethodMenu';
import { apiLabel, type Method } from '@/constants/api';
import { EXAMPLE_BODIES } from '@/constants/examples';
import { SEARCH_ICON, SEND_ICON } from '@/constants/icons';
import { colors, fonts, methodColors } from '@/constants/theme';
import { useOffline } from '@/hooks/useOffline';
import { LIST_PAGES, type ListPage } from '@/navigation/routes';
import { DEFAULT_QUERY, normalizePath, queryOf, readableQuery, routeOf, toRequestQuery } from '@/utils/paths';
import { errorText, sendChange, type ChangeResult } from '@/utils/request';

type QueryBarProps = {
  /** The list on this screen. Home has none. */
  page?: ListPage;
  /** The query string this screen was opened with, like "sort=-name&page=2". */
  query?: string;
  /** Called when a POST, PUT or DELETE to this screen's list worked, so the list can load again. */
  onListChanged?: () => void;
};

/** The last POST, PUT or DELETE: the API's answer, or why it couldn't be sent. */
type Outcome = ChangeResult | { method: Method; path: string; failed: string };

/** The hint under the bar for each method, like the CRUD app's. route is a list, like "colors". */
const HINTS: Record<Method, (route: string) => string> = {
  GET: route => `Search with a query string (filter, sort, select and page), like ${route}?sort=-name&page=2`,
  POST: route => `POST ${route} with a JSON body adds a new one.`,
  PUT: route => `PUT ${route}/<id> with the fields to change. Each card shows its ID.`,
  DELETE: route => `DELETE ${route}/<id> deletes one. Each card shows its ID.`,
};

/** What the bar shows while it's empty, for each method. */
const PLACEHOLDERS: Record<Method, (route: string) => string> = {
  GET: route => `${route}?sort=-name&page=1&limit=12`,
  POST: route => route,
  PUT: route => `${route}/<id>`,
  DELETE: route => `${route}/<id>`,
};

/**
 * How tall the inside of the bar is, and how wide the Search button is.
 * With the bar's black line around it, the button is a black square.
 */
const BAR_HEIGHT = 44;

/**
 * role="search" marks the bar as the page's search for screen readers (web only).
 * It isn't in React Native's list of roles, so it's set with accessibilityRole.
 */
const SEARCH_ROLE = Platform.OS === 'web' ? 'search' : undefined;

/**
 * Web only: Enter keeps the focus in the bar, so keyboard users stay where they were.
 * (React Native for Web takes the focus out of a one-line box on Enter, unless blurOnSubmit is false.)
 * A phone still hides its keyboard after Enter.
 */
const KEEP_FOCUS_ON_ENTER = Platform.OS === 'web' ? { blurOnSubmit: false } : {};

/**
 * The CRUD app's search bar (CRUDAPI/src/components/search/RequestBar.tsx), like Postman's.
 *
 * It's the first thing on every screen, and scrolls with it. On one line: the method button,
 * the API's address, the path and query string, and a square button that sends it.
 *
 * GET (green) is the search:
 * - The bar shows the request this screen's list sent.
 * - Type another one and press Search (or Enter), and that list opens on top of the stack.
 *
 * The method button opens a menu with the other three, which change the data:
 * - POST (yellow) adds one, and PUT (blue) changes one. Both send a JSON body, typed under the bar.
 * - DELETE (orange) deletes one.
 * - The button becomes Send (a paper plane), and the API's answer shows under the bar.
 *   If it changed this screen's list, the list loads again.
 */
export default function QueryBar({ page, query, onListChanged }: QueryBarProps) {
  const navigation = useNavigation();
  // Offline, the button (and Enter) is off.
  const offline = useOffline();

  // This screen's request, like "colors?page=1&limit=12". Home has none.
  const sent = page ? `${page.path}?${readableQuery(query || DEFAULT_QUERY)}` : '';

  const [method, setMethod] = useState<Method>('GET');
  // What's typed in the bar, and the message for a path it can't send.
  // null means nothing's been typed, so the bar shows this screen's request.
  const [draft, setDraft] = useState<{ text: string; error: string } | null>(null);
  const text = draft?.text ?? sent;
  const error = draft?.error ?? '';
  // The JSON body for POST and PUT.
  const [body, setBody] = useState('');
  // True while a POST, PUT or DELETE waits for its answer.
  const [sending, setSending] = useState(false);
  // Stops a second press from sending it twice, before sending shows.
  const busy = useRef(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const isGet = method === 'GET';
  const hasBody = method === 'POST' || method === 'PUT';
  const buttonLabel = isGet ? 'Search' : 'Send';
  // The list for the hints: this screen's, or colors on Home.
  const route = page?.path ?? 'colors';
  // The list the path starts with, for "Use an example". If it doesn't start with one, this screen's.
  const typedList = LIST_PAGES.find(item => item.path === routeOf(normalizePath(text)).split('/')[0].toLowerCase());
  const exampleList = typedList ?? page;

  const changeMethod = (next: Method) => {
    setMethod(next);
    // A message about the path was for the old method.
    if (draft?.error) setDraft({ text: draft.text, error: '' });
  };

  // GET: opens the list on top of the stack.
  const search = (target: ListPage, path: string) => {
    const next = toRequestQuery(queryOf(path));
    // Hides the keyboard, since the results open on a new screen.
    Keyboard.dismiss();
    // push puts a new screen on top. Going back shows this one again, with its own request in the bar.
    navigation.dispatch(StackActions.push(target.name, next === '' ? undefined : { query: next }));
    setDraft(null);
  };

  // POST, PUT or DELETE: sends it, and shows the answer under the bar.
  const send = async (target: ListPage, path: string) => {
    busy.current = true;
    // On a phone, hides the keyboard, so the answer can be seen.
    // Not on the web: that would take the focus out of the bar, and keyboard users would lose their place.
    if (Platform.OS !== 'web') Keyboard.dismiss();
    setSending(true);
    let next: Outcome;
    try {
      next = await sendChange(method, path, hasBody ? body : undefined);
      // It changed the list on this screen, so the list loads again to show that.
      if (next.status < 300 && target.path === page?.path) onListChanged?.();
    } catch (problem) {
      next = { method, path, failed: errorText(problem) };
    }
    busy.current = false;
    setSending(false);
    setOutcome(next);
    // iPhone screen readers don't read out changes by themselves, so the answer is announced.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(outcomeText(next));
  };

  const submit = () => {
    // Enter does nothing offline either. The message under the bar says why.
    if (offline || busy.current) return;
    const path = normalizePath(text);
    const [first = '', id] = routeOf(path).split('/');
    const target = LIST_PAGES.find(item => item.path === first.toLowerCase());
    const showError = (message: string) => setDraft({ text, error: message });

    // The path has to start with one of the lists.
    if (!target) {
      const paths = LIST_PAGES.map(item => item.path).join(', ');
      return showError(`Start the path with one of the lists (${paths}), like ${PLACEHOLDERS[method]('colors')}`);
    }
    const noun = target.noun[0];
    // GET: one item, like colors/123, isn't a list.
    if (isGet && id !== undefined) {
      return showError(
        `The grid shows lists, so find one ${noun} with a filter instead, like ${target.path}?_id=${id}`,
      );
    }
    // POST makes a new one, so the API picks its ID.
    if (method === 'POST' && id !== undefined) {
      return showError(`POST adds a new ${noun}, so leave the ID off, like ${target.path}`);
    }
    // PUT and DELETE are for one item, so they need its ID.
    if ((method === 'PUT' || method === 'DELETE') && !id) {
      return showError(`${method} needs the ID of one ${noun}, like ${target.path}/<id>. Each card shows its ID.`);
    }

    if (isGet) search(target, path);
    else send(target, path);
  };

  return (
    <View accessibilityRole={SEARCH_ROLE} style={styles.panel}>
      <View style={styles.bar}>
        <MethodMenu method={method} onChange={changeMethod} />

        {/* The address (.../api/) and the path sit side by side, on one line at every width. */}
        <View style={styles.urlField}>
          <Text numberOfLines={1} style={styles.urlBase}>
            {apiLabel()}/
          </Text>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={value => setDraft({ text: value, error: '' })}
            onSubmitEditing={submit}
            placeholder={PLACEHOLDERS[method](route)}
            placeholderTextColor="#6b6b6b"
            // Read out as "Path and query string". The method and the address before it are read out first.
            // For GET it's a search box.
            role={isGet ? 'searchbox' : undefined}
            aria-label="Path and query string"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect={false}
            spellCheck={false}
            inputMode="url"
            enterKeyHint={isGet ? 'search' : 'send'}
            {...KEEP_FOCUS_ON_ENTER}
          />
        </View>

        {/* White on black: Font Awesome's magnifying glass for Search, or its paper plane for Send.
            The button is read out as "Search" or "Send", so screen readers skip the picture itself. */}
        <Pressable
          role="button"
          aria-label={buttonLabel}
          aria-disabled={offline}
          disabled={offline}
          onPress={submit}
          style={({ pressed }) => [styles.send, pressed && !sending && styles.sendPressed, offline && styles.disabled]}
        >
          {({ pressed }) =>
            sending ? (
              // A spinner while it waits. The line under the bar says "Sending…" for screen readers.
              <ActivityIndicator aria-hidden size="small" color={colors.paper} />
            ) : (
              <Image
                source={isGet ? SEARCH_ICON : SEND_ICON}
                // expo-image turns accessibilityLabel into the <img>'s alt on the web. Empty means "skip it".
                accessibilityLabel=""
                tintColor={pressed ? colors.ink : colors.paper}
                contentFit="contain"
                style={styles.icon}
              />
            )
          }
        </Pressable>
      </View>

      {/* Under the bar: why the button is off, what went wrong (read out right away), or a hint. */}
      {offline ? (
        <Text style={[styles.message, styles.error]}>
          {`You're offline, so ${buttonLabel} is off until you're back online.`}
        </Text>
      ) : error !== '' ? (
        <Text role="alert" style={[styles.message, styles.error]}>
          {error}
        </Text>
      ) : (
        <Text style={styles.message}>{HINTS[method](route)}</Text>
      )}

      {hasBody ? (
        <BodyEditor
          body={body}
          onBodyChange={setBody}
          example={exampleList ? EXAMPLE_BODIES[exampleList.name] : undefined}
        />
      ) : null}

      {/* The API's answer. It's there (empty) as soon as POST, PUT or DELETE is picked,
          so screen readers notice when the answer shows up in it, and read it out. */}
      {!isGet ? (
        <View role="status" aria-live="polite">
          {sending ? (
            <Text style={styles.message}>{`Sending ${method} /${normalizePath(text)}…`}</Text>
          ) : outcome ? (
            <Answer outcome={outcome} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** The answer in words, for VoiceOver: "201 Created. Color created". */
function outcomeText(outcome: Outcome): string {
  if ('failed' in outcome) return `${outcome.method} /${outcome.path} wasn't sent. ${outcome.failed}`;
  const fields = Object.entries(outcome.errors).map(([field, text]) => `${field}: ${text}`);
  return [outcome.statusLabel, outcome.message, ...fields].filter(Boolean).join('. ');
}

/**
 * The API's answer to a POST, PUT or DELETE, like the CRUD app's line after a request:
 *   201 Created   POST /colors   85 ms
 *   Color created
 * Then the API's message for each field that's wrong, if any.
 *
 * Its edge is green when it worked (2xx), brown for an answer like 404 (4xx),
 * and red for a server error (5xx), or when the API couldn't be reached.
 */
function Answer({ outcome }: { outcome: Outcome }) {
  if ('failed' in outcome) {
    return (
      <View style={[styles.answer, { borderLeftColor: colors.bad }]}>
        <Text style={styles.answerTitle}>
          <Text style={[styles.answerMethod, { color: methodColors[outcome.method] }]}>{outcome.method}</Text>
          {` /${outcome.path} wasn't sent`}
        </Text>
        <Text style={styles.message}>{outcome.failed}</Text>
      </View>
    );
  }

  const { status, statusLabel, method, path, timeMs, message, errors } = outcome;
  const tone = status < 300 ? colors.ok : status < 500 ? colors.warn : colors.bad;
  const fields = Object.entries(errors);

  return (
    <View style={[styles.answer, { borderLeftColor: tone }]}>
      <View style={styles.answerLine}>
        <Text style={[styles.pill, { backgroundColor: tone }]}>{statusLabel}</Text>
        <Text style={[styles.answerMethod, { color: methodColors[method] }]}>{method}</Text>
        <Text style={styles.answerPath}>/{path}</Text>
        <Text style={styles.message}>{timeMs} ms</Text>
      </View>
      {message !== '' ? <Text style={styles.message}>{message}</Text> : null}
      {fields.length > 0 ? (
        <View role="list" style={styles.fieldList}>
          {fields.map(([field, text]) => (
            <Text key={field} role="listitem" style={styles.message}>
              <Text style={styles.field}>{field}</Text>: {text}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 8,
    marginBottom: 24,
  },
  // One row that never wraps:  method | address and path | Search
  bar: {
    flexDirection: 'row',
    minHeight: BAR_HEIGHT + 2,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  // Takes all the room between the method and the button.
  urlField: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 10,
  },
  // Only cut short (with …) when a long address, like a copy of the API on your computer,
  // would leave the path less than its minimum width.
  urlBase: {
    flexShrink: 1,
    fontFamily: fonts.code,
    fontSize: 13,
    color: colors.ink,
  },
  // The rest of the line. A long path scrolls inside it.
  // 16px keeps Safari on an iPhone from zooming in when it's tapped.
  input: {
    flex: 1,
    minWidth: 64,
    alignSelf: 'stretch',
    paddingVertical: 0,
    paddingRight: 10,
    fontFamily: fonts.code,
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  // Solid black, like the CRUD app's main button.
  // 1px wider than the inside of the bar is tall, for the bar's line on the right.
  // The line on its left only shows while it's pressed (and white).
  send: {
    width: BAR_HEIGHT + 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
    borderLeftWidth: 1,
    borderLeftColor: colors.ink,
  },
  sendPressed: {
    backgroundColor: colors.paper,
  },
  // A button that's off fades out, like the page buttons.
  disabled: {
    opacity: 0.4,
  },
  icon: {
    width: 20,
    height: 20,
  },
  message: {
    fontFamily: fonts.text,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  error: {
    color: colors.bad,
  },
  // Like the CRUD app's alerts: a thin line around it, and a thick colored edge on the left.
  answer: {
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderColor: colors.ink,
  },
  answerTitle: {
    fontFamily: fonts.ui,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  // The status, method, path and time. They wrap onto more lines on a small phone.
  answerLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 10,
    rowGap: 4,
  },
  // White on the answer's color, like "201 Created".
  pill: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 999,
    overflow: 'hidden',
    fontFamily: fonts.ui,
    fontSize: 13,
    fontWeight: '700',
    color: colors.paper,
  },
  answerMethod: {
    fontFamily: fonts.code,
    fontSize: 14,
    fontWeight: '700',
  },
  answerPath: {
    flexShrink: 1,
    fontFamily: fonts.code,
    fontSize: 14,
    color: colors.ink,
  },
  fieldList: {
    gap: 2,
  },
  field: {
    fontFamily: fonts.code,
    fontWeight: '700',
  },
});
