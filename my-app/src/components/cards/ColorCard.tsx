import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { asObject, toHex, toText, type JsonObject } from '@/utils/format';

import CardShell from './CardShell';
import Facts from './Facts';
import Swatch from './Swatch';

/**
 * A color from /api/colors, like the CRUD app's ColorCard:
 * a big swatch, its color types, and the pallette it belongs to.
 */
export default function ColorCard({ item }: { item: JsonObject }) {
  const id = typeof item._id === 'string' ? item._id : null;
  const types: unknown[] = Array.isArray(item.colorType) ? item.colorType : item.colorType ? [item.colorType] : [];
  const hex = toHex(item.hexcode);

  // The API sends the whole pallette, or just its _id.
  const pallette = asObject(item.pallette);
  const palletteId = pallette ? toText(pallette._id) : typeof item.pallette === 'string' ? item.pallette : null;

  return (
    <CardShell kind="Color" title={toText(item.name)} subtitle={hex ? hex.toUpperCase() : toText(item.hexcode)}>
      {item.hexcode !== undefined ? <Swatch hexcode={item.hexcode} opacity={item.opacity} size="large" /> : null}
      {types.length > 0 ? (
        <View role="list" aria-label="Color types" style={styles.tags}>
          {types.map((type, index) => (
            <Text key={`${toText(type)}-${index}`} role="listitem" style={styles.tag}>
              {toText(type)}
            </Text>
          ))}
        </View>
      ) : null}
      <Facts
        labelWidth={64}
        items={[
          ['Opacity', item.opacity !== undefined ? `${toText(item.opacity)}%` : undefined],
          ['Pallette', pallette ? toText(pallette.name) || palletteId : palletteId],
          ['ID', id],
        ]}
      />
    </CardShell>
  );
}

const styles = StyleSheet.create({
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  tag: {
    paddingHorizontal: 7,
    borderWidth: 1,
    borderColor: colors.ink,
    fontFamily: fonts.ui,
    fontSize: 13,
    color: colors.ink,
  },
});
