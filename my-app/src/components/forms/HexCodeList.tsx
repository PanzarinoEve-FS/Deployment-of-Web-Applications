import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import Swatch from '@/components/cards/Swatch';
import { ADDED_HEX } from '@/constants/colorTypes';
import { colors, fonts } from '@/constants/theme';
import { isHex } from '@/utils/validation';

import { fieldStyles, PLACEHOLDER_COLOR } from './fieldStyles';

type HexCodeListProps = {
  hexcodes: string[];
  onChange: (hexcodes: string[]) => void;
  /** What's wrong with the list, after Save was pressed. */
  error?: string;
};

/**
 * A pallette's hex codes, one row each, like the CRUD app's HexCodeList:
 * a swatch that shows the color as it's typed, the hex code, and a × to take it out.
 * "+ Add a hex code" adds a grey one at the end.
 *
 * A pallette needs at least one, so the × is off while there's only one left.
 */
export default function HexCodeList({ hexcodes, onChange, error }: HexCodeListProps) {
  const update = (index: number, value: string) => onChange(hexcodes.map((code, i) => (i === index ? value : code)));
  const remove = (index: number) => onChange(hexcodes.filter((_, i) => i !== index));
  const add = () => onChange([...hexcodes, ADDED_HEX]);
  const onlyOne = hexcodes.length <= 1;

  return (
    <View style={fieldStyles.field}>
      <Text aria-hidden style={fieldStyles.label}>
        Hex codes
        <Text style={fieldStyles.labelNote}> ({hexcodes.length}, the server counts them for NumberofColors)</Text>
      </Text>
      <View role="list" aria-label={`Hex codes, ${hexcodes.length}`} style={styles.rows}>
        {hexcodes.map((code, index) => {
          // Only marked red after Save was pressed, not while it's still being typed.
          const wrong = Boolean(error) && !isHex(code);
          return (
            <View key={index} role="listitem" style={styles.row}>
              <Swatch hexcode={code} size="medium" />
              <TextInput
                value={code}
                onChangeText={value => update(index, value)}
                aria-label={`Hex code ${index + 1}`}
                placeholder="#ff4500"
                placeholderTextColor={PLACEHOLDER_COLOR}
                autoCapitalize="none"
                autoCorrect={false}
                spellCheck={false}
                maxLength={7}
                style={[fieldStyles.input, styles.input, wrong && fieldStyles.inputError]}
              />
              <Pressable
                role="button"
                aria-label={`Remove hex code ${index + 1}`}
                aria-disabled={onlyOne}
                disabled={onlyOne}
                onPress={() => remove(index)}
                style={({ pressed }) => [styles.remove, pressed && styles.dark, onlyOne && styles.off]}
              >
                {({ pressed }) => <Text style={[styles.removeText, pressed && styles.darkText]}>×</Text>}
              </Pressable>
            </View>
          );
        })}
      </View>
      <Pressable role="button" onPress={add} style={({ pressed }) => [styles.add, pressed && styles.dark]}>
        {({ pressed }) => <Text style={[styles.addText, pressed && styles.darkText]}>+ Add a hex code</Text>}
      </Pressable>
      {error ? <Text style={[fieldStyles.note, fieldStyles.error]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: fonts.code,
  },
  remove: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  removeText: {
    fontFamily: fonts.ui,
    fontSize: 22,
    lineHeight: 24,
    color: colors.ink,
  },
  add: {
    alignSelf: 'flex-start',
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.ink,
    borderStyle: 'dashed',
    backgroundColor: colors.paper,
  },
  addText: {
    fontFamily: fonts.ui,
    fontSize: 14,
    color: colors.ink,
  },
  dark: {
    backgroundColor: colors.ink,
  },
  darkText: {
    color: colors.paper,
  },
  off: {
    opacity: 0.4,
  },
});
