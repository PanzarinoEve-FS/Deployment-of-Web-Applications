import { CommonActions, useLinkProps } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { useOffline } from '@/hooks/useOffline';
import type { ListScreenName, RootStackParamList } from '@/navigation/routes';
import { markCurrent } from '@/utils/a11y';
import { pageNumbers } from '@/utils/pages';

type PaginationProps = {
  /** The list's screen, like Colors. */
  screen: ListScreenName;
  /** The page that's open. */
  page: number;
  /** How many pages there are. */
  totalPages: number;
  /** The query string for another page, like "page=3&limit=12". */
  queryFor: (page: number) => string;
  /** True while a page loads. */
  disabled?: boolean;
};

/**
 * Page links, like the CRUD app's page buttons:  ‹ Prev  1 … 4 5 6 … 9  Next ›
 *
 * - It's a `<nav>` with a list inside, so screen readers can jump to it and hear how many links there are.
 * - Each page has its own address on the web, like /colors?page=2&limit=12.
 * - The current page is black, and screen readers hear "current page".
 * - They're all off while a page loads, and while the app is offline.
 */
export default function Pagination({ screen, page, totalPages, queryFor, disabled: loading = false }: PaginationProps) {
  const disabled = useOffline() || loading;
  // One page (or none) doesn't need links, unless it's a page past the end.
  if (totalPages <= 1 && page <= 1) return null;

  // From a page past the end, Prev goes back to the last page.
  const previous = page > totalPages ? Math.max(totalPages, 1) : page - 1;
  const links = { screen, queryFor };

  return (
    <View role="navigation" aria-label="Pages of results" style={styles.bar}>
      <View role="list" style={styles.list}>
        <View role="listitem">
          <PageLink
            {...links}
            to={previous}
            label="‹ Prev"
            accessibilityLabel="Previous page"
            disabled={disabled || page <= 1}
          />
        </View>
        {pageNumbers(page, totalPages).map((item, index) =>
          item === '…' ? (
            // A gap in the page numbers. Screen readers skip it.
            <View key={`gap-${index}`} role="listitem" aria-hidden>
              <Text style={styles.gap}>…</Text>
            </View>
          ) : (
            <View key={item} role="listitem">
              <PageLink
                {...links}
                to={item}
                label={String(item)}
                accessibilityLabel={`Page ${item}`}
                current={item === page}
                disabled={disabled}
              />
            </View>
          ),
        )}
        <View role="listitem">
          <PageLink
            {...links}
            to={page + 1}
            label="Next ›"
            accessibilityLabel="Next page"
            disabled={disabled || page >= totalPages}
          />
        </View>
      </View>
      <Text style={styles.label}>
        Page {page} of {Math.max(totalPages, 1)}
      </Text>
    </View>
  );
}

type PageLinkProps = {
  screen: ListScreenName;
  queryFor: (page: number) => string;
  /** The page it opens. */
  to: number;
  /** What it shows, like "‹ Prev". */
  label: string;
  /** What screen readers say, like "Previous page". */
  accessibilityLabel: string;
  current?: boolean;
  disabled: boolean;
};

/**
 * One page link. On the web it's a real `<a href>`, so it can also open in a new tab.
 * The current page is black. A link that's off fades out and has no address.
 */
function PageLink({ screen, queryFor, to, label, accessibilityLabel, current = false, disabled }: PageLinkProps) {
  const query = queryFor(to);
  // setParams changes this screen's query string, instead of opening a new screen.
  const link = useLinkProps<RootStackParamList>({
    screen,
    params: { query },
    action: CommonActions.setParams({ query }),
  });

  return (
    <Pressable
      {...(disabled ? { role: link.role } : link)}
      aria-label={accessibilityLabel}
      {...markCurrent(current)}
      aria-disabled={disabled}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        (current || pressed) && styles.buttonDark,
        disabled && !current && styles.buttonDisabled,
      ]}
    >
      {({ pressed }) => <Text style={[styles.buttonText, (current || pressed) && styles.buttonTextDark]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The links on one line (wrapping when they don't fit), then "Page 2 of 9".
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
  },
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
  },
  button: {
    minWidth: 35,
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  buttonDark: {
    backgroundColor: colors.ink,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  // The CRUD app's page buttons use its body text size (17px).
  buttonText: {
    fontFamily: fonts.ui,
    fontSize: 17,
    lineHeight: 26,
    color: colors.ink,
  },
  buttonTextDark: {
    color: colors.paper,
  },
  gap: {
    paddingHorizontal: 2,
    fontFamily: fonts.text,
    fontSize: 17,
    color: colors.ink,
  },
  label: {
    marginLeft: 8,
    fontFamily: fonts.text,
    fontSize: 14.4,
    color: colors.ink,
  },
});
