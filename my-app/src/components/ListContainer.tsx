import { useState } from 'react';
import { FlatList, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import type { ScreenName } from '@/navigation/routes';

import ListItem, { BOX_SPACE, LINK_MARGIN, nameStyle, type ListItemData } from './ListItem';

type ListContainerProps = {
  /** The links to show. */
  data: ListItemData[];
  /** The screen that's open, so its link can be marked. */
  current?: ScreenName;
};

/** The links' text size. It only gets smaller on a phone too narrow for all four names at 15px. */
const LARGEST = 15;
/** The smallest the text can get. */
const SMALLEST = 11;
/** A couple of spare pixels per link, so rounding never cuts a name short. */
const SPARE = 2;

/**
 * The header's links, in four equal columns.
 *
 * React Native has no CSS grid, so:
 * - numColumns={4} lays the links out in a row of four.
 * - flex: 1 on each one (in ListItem) makes the columns equal, like grid-template-columns: 1fr 1fr 1fr 1fr.
 *
 * Like a column in CSS grid, a link never gets narrower than its name on one line.
 * When a quarter of the bar is too narrow (on a phone, for "Color Pallettes"),
 * that link gets the width its name needs, and the others share the rest equally.
 *
 * role="list" makes it a list for screen readers (a `<ul>` on the web),
 * and each ListItem is one item in it (an `<li>`).
 */
export default function ListContainer({ data, current }: ListContainerProps) {
  // The bar's width, and how wide each name is on one line at 15px.
  // Both are measured once the bar is on the screen.
  const [barWidth, setBarWidth] = useState(0);
  const [nameWidths, setNameWidths] = useState<Record<string, number>>({});

  const measured = barWidth > 0 && data.every(item => nameWidths[item.id] !== undefined);
  const namesWidth = data.reduce((total, item) => total + (nameWidths[item.id] ?? 0), 0);
  // The room left for the names after every link's margin, border and padding.
  const room = barWidth - data.length * (2 * LINK_MARGIN + BOX_SPACE + SPARE);
  const fontSize =
    measured && namesWidth > room ? Math.max(SMALLEST, Math.floor((LARGEST * room) / namesWidth)) : LARGEST;

  const minWidthOf = (item: ListItemData) => {
    const width = nameWidths[item.id];
    return width === undefined ? undefined : Math.ceil((width * fontSize) / LARGEST) + BOX_SPACE + SPARE;
  };

  const measureName = (id: string) => (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    setNameWidths(widths => (widths[id] === width ? widths : { ...widths, [id]: width }));
  };

  return (
    <View style={styles.bar} onLayout={event => setBarWidth(event.nativeEvent.layout.width)}>
      {/* Invisible copies of the names at 15px, to measure how wide each one is on one line.
          They're in a box with no size, so they take up no room, and screen readers skip them. */}
      <View style={styles.measure} aria-hidden>
        <View style={styles.measureRow}>
          {data.map(item => (
            <Text key={item.id} style={[nameStyle, { fontSize: LARGEST }]} onLayout={measureName(item.id)}>
              {item.name}
            </Text>
          ))}
        </View>
      </View>
      <FlatList
        role="list"
        style={styles.list}
        data={data}
        // FlatList only draws its links again when data or extraData changes.
        extraData={{ fontSize, nameWidths, current }}
        numColumns={4}
        scrollEnabled={false}
        // A link works on the first tap while the keyboard is up (and closes it).
        // Without this, that tap would only close the keyboard.
        keyboardShouldPersistTaps="handled"
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <ListItem item={item} active={item.screen === current} fontSize={fontSize} minWidth={minWidthOf(item)} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Spans the full width of the header.
  bar: {
    alignSelf: 'stretch',
  },
  // A FlatList grows to fill the screen by default. The header shouldn't.
  list: {
    flexGrow: 0,
  },
  // A box with no size that can't be seen or pressed.
  measure: {
    position: 'absolute',
    width: 0,
    height: 0,
    overflow: 'hidden',
    opacity: 0,
    pointerEvents: 'none',
  },
  // Wide enough that no name wraps, so each one measures its full width.
  measureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: 2000,
  },
});
