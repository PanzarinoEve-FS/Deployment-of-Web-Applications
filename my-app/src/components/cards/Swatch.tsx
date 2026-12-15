import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { toHex, toText } from '@/utils/format';

type SwatchProps = {
  /** The color, like "#ff4500". */
  hexcode: unknown;
  /** 0 to 100, like a color's opacity in the API. */
  opacity?: unknown;
  /** small in a pallette's row, medium next to a hex code in a form, large on a color card. */
  size?: 'small' | 'medium' | 'large';
  /** True inside a SwatchStrip, which reads out all the hex codes at once instead. */
  hidden?: boolean;
};

/**
 * A square of color, like the CRUD app's Swatch.
 * - A see-through color shows over grey and white squares.
 * - A value that isn't a hex code shows an empty square with a line through it.
 */
export default function Swatch({ hexcode, opacity = 100, size = 'small', hidden = false }: SwatchProps) {
  const hex = toHex(hexcode);
  const amount = Number(opacity);
  const alpha = Number.isFinite(amount) ? Math.min(Math.max(amount, 0), 100) / 100 : 1;
  const label = hex
    ? `${hex.toUpperCase()}${alpha < 1 ? ` at ${Math.round(alpha * 100)}%` : ''}`
    : `${toText(hexcode)} isn't a hex code`;
  const large = size === 'large';

  return (
    // accessible makes a phone's screen reader stop on the swatch and read its label.
    // (The web reads role="img" and aria-label without it.)
    <View
      accessible={!hidden}
      role={hidden ? undefined : 'img'}
      aria-label={hidden ? undefined : label}
      aria-hidden={hidden}
      style={[styles.swatch, styles[size]]}
    >
      {hex && alpha < 1 ? <Checkerboard cell={large ? 8 : 4} rows={large ? 9 : 5} columns={large ? 64 : 5} /> : null}
      {hex ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: hex, opacity: alpha }]} />
      ) : (
        <View style={styles.invalidLine} />
      )}
    </View>
  );
}

type CheckerboardProps = { cell: number; rows: number; columns: number };

/**
 * Grey and white squares, white in the top left like the CRUD app's.
 * The swatch hides any that don't fit.
 */
function Checkerboard({ cell, rows, columns }: CheckerboardProps) {
  return (
    <View style={StyleSheet.absoluteFill}>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={styles.checkerRow}>
          {Array.from({ length: columns }, (_, column) => (
            <View
              key={column}
              style={{ width: cell, height: cell, backgroundColor: (row + column) % 2 ? colors.checker : colors.paper }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

/** A row of small swatches for a pallette's hex codes. A very long list stops at 30. */
export function SwatchStrip({ hexcodes, max = 30 }: { hexcodes: unknown[]; max?: number }) {
  return (
    <View accessible role="img" aria-label={`Hex codes: ${hexcodes.map(toText).join(', ')}`} style={styles.strip}>
      {hexcodes.slice(0, max).map((code, index) => (
        <Swatch key={`${toText(code)}-${index}`} hexcode={code} hidden />
      ))}
      {hexcodes.length > max ? <Text style={styles.more}>+{hexcodes.length - max}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  swatch: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  small: {
    width: 18,
    height: 18,
  },
  medium: {
    width: 44,
    height: 44,
  },
  large: {
    alignSelf: 'stretch',
    height: 72,
  },
  checkerRow: {
    flexDirection: 'row',
  },
  // A line from corner to corner, for a value that isn't a color.
  invalidLine: {
    position: 'absolute',
    top: '50%',
    left: '-25%',
    width: '150%',
    height: 1,
    backgroundColor: colors.ink,
    transform: [{ rotate: '-45deg' }],
  },
  strip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 3,
  },
  more: {
    marginLeft: 4,
    fontFamily: fonts.text,
    fontSize: 13,
    color: colors.ink,
  },
});
