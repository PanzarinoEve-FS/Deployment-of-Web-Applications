import { CommonActions, StackActions, useLinkProps } from '@react-navigation/native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { useOffline } from '@/hooks/useOffline';
import { usePalletteNames } from '@/hooks/usePalletteNames';
import type { FormParams, ListScreenName, RootStackParamList } from '@/navigation/routes';
import { markCurrent } from '@/utils/a11y';
import { DEFAULT_QUERY } from '@/utils/paths';

/** A ready-made search, like the CRUD app's quick searches. */
export type QuickSearch = { label: string; query: string };

/** The Pallettes screen's quick searches, like the CRUD app's. */
export const PALLETTE_SEARCHES: QuickSearch[] = [
  { label: 'A to Z', query: 'sort=name&page=1&limit=12' },
  { label: 'Z to A', query: 'sort=-name&page=1&limit=12' },
  { label: 'Most hex codes first', query: 'sort=-NumberofColors,name&page=1&limit=12' },
  { label: 'Newest first', query: 'sort=-_id&page=1&limit=12' },
];

/** The Colors screen's quick searches, like the CRUD app's. */
export const COLOR_SEARCHES: QuickSearch[] = [
  { label: 'A to Z', query: 'sort=name&page=1&limit=12' },
  { label: 'Blue or green', query: 'colorType[in]=blue,green&sort=name&page=1&limit=12' },
  { label: 'Dark shades', query: 'colorType=black&sort=name&page=1&limit=12' },
  { label: 'Most see-through first', query: 'sort=opacity,name&page=1&limit=12' },
  { label: 'Newest first', query: 'sort=-_id&page=1&limit=12' },
];

/** The search that shows one pallette's colors, A to Z. */
export function colorsInPallette(id: string): string {
  return `pallette=${id}&sort=name&page=1&limit=12`;
}

type NewLinkProps = {
  /** Like "New pallette". */
  label: string;
  screen: 'PalletteForm' | 'ColorForm';
  params?: FormParams;
};

/**
 * The black "+ New pallette" button above a list. It opens the form on top of the list.
 * On the web it's a link to /new-pallette.
 */
export function NewLink({ label, screen, params }: NewLinkProps) {
  const offline = useOffline();
  const link = useLinkProps<RootStackParamList>({ screen, params, action: StackActions.push(screen, params) });

  return (
    <Pressable
      {...(offline ? { role: link.role } : link)}
      aria-disabled={offline}
      disabled={offline}
      style={({ pressed }) => [styles.newButton, pressed && styles.newPressed, offline && styles.off]}
    >
      {({ pressed }) => <Text style={[styles.newText, pressed && styles.newTextPressed]}>+ {label}</Text>}
    </Pressable>
  );
}

type QuickLinksProps = {
  /** Like "Quick searches". */
  label: string;
  screen: ListScreenName;
  links: QuickSearch[];
  /** The query string the list shows now, so its chip can be marked. */
  current: string;
};

/** A row of ready-made searches. Each one is a link that shows that search in this list. */
export function QuickLinks({ label, screen, links, current }: QuickLinksProps) {
  return (
    <ChipRow label={label}>
      {links.map(link => (
        <QuickChip key={link.query} screen={screen} {...link} active={link.query === current} />
      ))}
    </ChipRow>
  );
}

/**
 * "Show the colors in": a chip for each pallette, like the CRUD app's pallette dropdown.
 * Picking one shows just that pallette's colors. "All pallettes" shows them all again.
 */
export function PalletteFilter({ current }: { current: string | null }) {
  const { state } = usePalletteNames();

  if (state.status !== 'ready') {
    return (
      <ChipRow label="Show the colors in">
        <Text style={styles.message}>
          {state.status === 'loading'
            ? 'Loading the pallettes…'
            : "Couldn't load the pallettes. Is the server running?"}
        </Text>
      </ChipRow>
    );
  }
  return (
    <ChipRow label="Show the colors in">
      <QuickChip screen="Colors" label="All pallettes" query={DEFAULT_QUERY} active={!current} />
      {state.data.map(pallette => (
        <QuickChip
          key={pallette.id}
          screen="Colors"
          label={pallette.name}
          query={colorsInPallette(pallette.id)}
          active={pallette.id === current}
        />
      ))}
    </ChipRow>
  );
}

/**
 * A label, then a row of chips that scrolls sideways when it doesn't fit,
 * so a long row doesn't push the list far down on a phone.
 */
function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        // role="list" makes the chips a list on the web (a <ul>) and for screen readers.
        role="list"
        aria-label={label}
        // A chip works on the first tap while the keyboard is up, like the list around it.
        // Without this, that tap would only close the keyboard.
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.chips}
      >
        {children}
      </ScrollView>
    </View>
  );
}

type QuickChipProps = QuickSearch & {
  screen: ListScreenName;
  /** True for the search the list shows now. It's black, and screen readers hear "current page". */
  active: boolean;
};

/**
 * One search as a chip. setParams changes this list's query string in place,
 * like the page links, instead of opening another screen.
 */
function QuickChip({ screen, label, query, active }: QuickChipProps) {
  const offline = useOffline();
  const link = useLinkProps<RootStackParamList>({
    screen,
    params: { query },
    action: CommonActions.setParams({ query }),
  });

  return (
    <View role="listitem">
      <Pressable
        {...(offline ? { role: link.role } : link)}
        {...markCurrent(active)}
        aria-disabled={offline}
        disabled={offline}
        style={({ pressed }) => [styles.chip, (active || pressed) && styles.chipDark, offline && styles.off]}
      >
        {({ pressed }) => <Text style={[styles.chipText, (active || pressed) && styles.chipTextDark]}>{label}</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  newButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.ink,
  },
  newPressed: {
    backgroundColor: colors.paper,
  },
  newText: {
    fontFamily: fonts.ui,
    fontSize: 16,
    fontWeight: '600',
    color: colors.paper,
  },
  newTextPressed: {
    color: colors.ink,
  },
  group: {
    gap: 6,
  },
  label: {
    fontFamily: fonts.ui,
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  chips: {
    gap: 6,
  },
  chip: {
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  chipDark: {
    backgroundColor: colors.ink,
  },
  chipText: {
    fontFamily: fonts.ui,
    fontSize: 14,
    color: colors.ink,
  },
  chipTextDark: {
    color: colors.paper,
  },
  message: {
    fontFamily: fonts.text,
    fontSize: 14,
    color: colors.ink,
  },
  off: {
    opacity: 0.4,
  },
});
