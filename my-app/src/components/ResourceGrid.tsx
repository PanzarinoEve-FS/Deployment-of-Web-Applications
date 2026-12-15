import { CommonActions, useLinkProps, useNavigation } from '@react-navigation/native';
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { FlatList, Platform, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import Heading from '@/components/Heading';
import Notice from '@/components/Notice';
import Pagination from '@/components/Pagination';
import QueryBar from '@/components/QueryBar';
import { ErrorMessage, Loading } from '@/components/Status';
import { pageSide } from '@/constants/layout';
import { colors, fonts } from '@/constants/theme';
import { useApiList, type ListResult } from '@/hooks/useApiList';
import { useChanges } from '@/hooks/useChanges';
import { useOffline } from '@/hooks/useOffline';
import { useHeadingRef } from '@/navigation/focus';
import type { ListPage, ListScreenName, RootStackParamList } from '@/navigation/routes';
import { toText, type JsonObject } from '@/utils/format';
import { DEFAULT_QUERY, hasParam, onlyPages, paramValue, queryOf, setPageParam } from '@/utils/paths';

// The CRUD app's card grid
// React Native has no CSS grid, so this works out the same number of columns from the screen's width
const MIN_CARD_WIDTH = 240;
const GAP = 16;

/**
 * One cell of the grid. null is an empty cell that fills out the last row,
 * so its cards stay as wide as the ones above them.
 */
type Cell = JsonObject | null;

/** What the grid hands each card, along with its item. */
export type CardHelpers = {
  /**
   * For a card's Delete button, after it worked.
   * If that was the only card on a page after the first, the page before it opens,
   * like the CRUD app does.
   */
  onDeleted: () => void;
};

type ResourceGridProps = {
  /** The list's title, its API route (like "colors") and what its items are called. */
  page: ListPage;
  /**
   * The query string from the screen's route params, like "sort=-name&page=2".
   * Without one, the list shows its first page.
   */
  query?: string;
  /** Draws one card. */
  renderCard: (item: JsonObject, helpers: CardHelpers) => ReactElement;
  /** Under the title: the New button and the quick searches. */
  toolbar?: ReactNode;
  /**
   * What to show while nothing is saved yet, instead of "No colors yet."
   * cardWidth is how wide one card in the grid is, and refresh loads the list again.
   */
  renderEmpty?: (grid: { cardWidth: number; refresh: () => void }) => ReactNode;
};

/**
 * One list from the CRUD API as a grid of cards, one page at a time.
 *
 * On the web it reads like a page: the query bar, an `<h1>`, the cards
 * (each one an `<article>` with an `<h2>`), and then a `<nav>` of page links.
 */
export default function ResourceGrid({ page, query, renderCard, renderEmpty, toolbar }: ResourceGridProps) {
  const navigation = useNavigation();
  const [width, setWidth] = useState(0);
  const listRef = useRef<FlatList<Cell>>(null);
  // The <h1>, so the focus can move to it when a new page opens.
  const headingRef = useHeadingRef();

  // The request, like "colors?page=1&limit=12". The query bar at the top shows the same.
  const requestQuery = query || DEFAULT_QUERY;
  const requestPath = `${page.path}?${requestQuery}`;
  const pageNumber = Number(paramValue(requestPath, 'page')) || 1;
  // True for a plain list, with no filter, sort or select in the query string.
  const plain = onlyPages(requestQuery);
  const { state: list, lastData, retry } = useApiList(requestPath);

  // A new request (like the next page) starts at the top of the list.
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [requestPath]);

  // The message on top of the list, like "POST /colors: 201 Created. Color created".
  // A new one scrolls back up, so it can be seen.
  const { notices, showNotice } = useChanges();
  const notice = notices[page.name] ?? null;
  useEffect(() => {
    if (notice) listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [notice]);

  // A message is about what was just done, so it goes away once you leave the list
  // (for a form, another screen or Home), and doesn't show up again the next time it opens.
  // A form leaves its message after that, for when it comes back here.
  useEffect(() => {
    const clear = () => showNotice(page.name, null);
    const stopListening = navigation.addListener('blur', clear);
    return () => {
      stopListening();
      clear();
    };
  }, [navigation, page.name, showNotice]);

  // How many columns fit, and how wide each card is.
  const side = pageSide(width);
  const inner = width - side * 2;
  const columns = Math.max(1, Math.floor((inner + GAP) / (MIN_CARD_WIDTH + GAP)));
  const cardWidth = (inner - GAP * (columns - 1)) / columns;

  // The cards, plus empty cells to fill out the last row.
  const items = list.status === 'ready' ? list.data.items : [];
  const emptyCells = (columns - (items.length % columns)) % columns;
  const cells: Cell[] = items.length > 0 ? [...items, ...Array<Cell>(emptyCells).fill(null)] : [];

  // The number of pages from the newest answer that had one. It stays while the next page loads 
  // so the page links don't disappear (they just turn off).
  const totalPages = lastData?.totalPages ?? null;

  // A screen under the top of the stack is hidden and measures 0 wide.
  // That's skipped, so its grid stays as it was for when it's shown again.
  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    if (next > 0) setWidth(next);
  };

  // The query string for another page, like "page=3&limit=12". The rest of it stays the same.
  const queryFor = (next: number) => queryOf(setPageParam(requestPath, next));

  // After the only card on page 3 is deleted, page 2 opens, since page 3 is gone.
  const helpers: CardHelpers = {
    onDeleted: () => {
      if (items.length === 1 && pageNumber > 1) {
        navigation.dispatch(CommonActions.setParams({ query: queryFor(pageNumber - 1) }));
      }
    },
  };

  const plural = page.noun[1];

  // What shows instead of cards: loading, an error, or nothing found.
  let empty: ReactElement;
  if (list.status === 'loading') {
    empty = <Loading message={`Loading ${plural}…`} />;
  } else if (list.status === 'error') {
    const title = plain ? `Could not load the ${plural}` : "That search didn't work";
    empty = <ErrorMessage title={title} message={list.message} onRetry={retry} />;
  } else if (plain && pageNumber === 1 && renderEmpty) {
    empty = <View>{renderEmpty({ cardWidth, refresh: retry })}</View>;
  } else {
    let message = `No ${plural} match this search.`;
    if (plain) message = pageNumber > 1 ? `No ${plural} on page ${pageNumber}.` : `No ${plural} yet.`;
    empty = <Text style={[styles.text, styles.empty]}>{message}</Text>;
  }

  return (
    <View style={styles.screen} onLayout={onLayout}>
      <FlatList
        // FlatList can't change its number of columns in place,
        // so a new key makes a fresh list when the screen gets wider or narrower.
        key={columns}
        ref={listRef}
        // No role="list" here: the list would also hold the query bar, the title and the page links since they scroll with it. 
        // Each card is an <article> with its own heading.
        data={cells}
        numColumns={columns}
        keyExtractor={(item, index) => (item ? `${toText(item._id ?? item.id)}-${index}` : `empty-${index}`)}
        renderItem={({ item }) => (
          <View style={columns > 1 ? styles.cell : undefined}>{item ? renderCard(item, helpers) : null}</View>
        )}
        // The space between cards: across a row, and between rows.
        columnWrapperStyle={columns > 1 ? styles.row : undefined}
        ItemSeparatorComponent={RowGap}
        contentContainerStyle={[styles.content, { paddingHorizontal: side }]}
        // Pressing Search works while the keyboard is up, and on a phone dragging the list hides it.
        // Not on the web: there every scroll would take the cursor out of the query bar, even the browser's own scroll to it.
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
        ListHeaderComponent={
          <View>
            {/* The query bar is the first thing on the page, and scrolls with it.
                A new request (like the next page) starts it over, so it shows that request.
                A POST, PUT or DELETE sent from it to this list loads the list again. */}
            <QueryBar key={requestPath} page={page} query={query} onListChanged={retry} />
            <View style={styles.header}>
              <Heading level={1} ref={headingRef}>
                {page.title}
              </Heading>
              {list.status === 'ready' ? (
                <Summary
                  result={list.data}
                  noun={page.noun}
                  // page can't be used with skip, so "See them all in pages" only shows without skip.
                  pageThrough={hasParam(requestPath, 'skip') ? undefined : { screen: page.name, query: queryFor(1) }}
                />
              ) : (
                <Text style={styles.summary}> </Text>
              )}
            </View>
            {toolbar ? <View style={styles.toolbar}>{toolbar}</View> : null}
            <View style={notice ? styles.notice : undefined}>
              <Notice notice={notice} onClose={() => showNotice(page.name, null)} />
            </View>
          </View>
        }
        ListEmptyComponent={empty}
        ListFooterComponent={
          totalPages !== null && (totalPages > 1 || pageNumber > 1) ? (
            <View style={styles.footer}>
              <Pagination
                screen={page.name}
                page={pageNumber}
                totalPages={totalPages}
                queryFor={queryFor}
                disabled={list.status === 'loading'}
              />
            </View>
          ) : undefined
        }
      />
    </View>
  );
}

type SummaryProps = {
  result: ListResult;
  noun: [singular: string, plural: string];
  /** Where "See them all in pages" goes: this list's first page. */
  pageThrough?: { screen: ListScreenName; query: string };
};

/**
 * The count under the title, like the CRUD app's: "12 of 105 colors".
 * When the API stopped at its default limit of 10 without pages, a link offers to show the rest in pages.
 */
function Summary({ result, noun: [singular, plural], pageThrough }: SummaryProps) {
  const { count, total, totalPages } = result;
  if (totalPages === null && total > count) {
    return (
      <Text style={styles.summary}>
        Showing the first {count} of {total} {plural}.{' '}
        {pageThrough ? <PageThroughLink {...pageThrough} /> : null}
      </Text>
    );
  }
  const of = total !== count ? ` of ${total}` : '';
  return (
    <Text style={styles.summary}>
      {count}
      {of} {count === 1 && !of ? singular : plural}
    </Text>
  );
}

/**
 * "See them all in pages": a link to the list's first page.
 * It's off while the app is offline.
 */
function PageThroughLink({ screen, query }: { screen: ListScreenName; query: string }) {
  const offline = useOffline();
  // setParams changes this screen's query string, instead of opening a new screen.
  const link = useLinkProps<RootStackParamList>({
    screen,
    params: { query },
    action: CommonActions.setParams({ query }),
  });

  return (
    <Text
      {...(offline ? { role: link.role } : link)}
      aria-disabled={offline}
      style={[styles.linkButton, offline && styles.disabled]}
    >
      See them all in pages
    </Text>
  );
}

/** The space between rows of cards. */
function RowGap() {
  return <View style={styles.rowGap} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    paddingTop: 24,
    paddingBottom: 48,
  },
  header: {
    gap: 4,
    marginBottom: 24,
  },
  toolbar: {
    gap: 14,
    marginBottom: 24,
  },
  notice: {
    marginBottom: 24,
  },
  summary: {
    fontFamily: fonts.text,
    fontSize: 15,
    color: colors.ink,
  },
  linkButton: {
    textDecorationLine: 'underline',
  },
  // A link that's off fades out, like the page links.
  disabled: {
    opacity: 0.4,
  },
  row: {
    gap: GAP,
  },
  // Every cell in a row gets an equal share of its width, like 1fr.
  cell: {
    flex: 1,
  },
  rowGap: {
    height: GAP,
  },
  footer: {
    marginTop: 24,
  },
  text: {
    fontFamily: fonts.text,
    fontSize: 16,
    lineHeight: 24,
    color: colors.ink,
  },
  empty: {
    paddingVertical: 32,
    textAlign: 'center',
  },
});
