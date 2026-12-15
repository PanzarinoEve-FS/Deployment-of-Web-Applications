import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { useDelete } from '@/hooks/useDelete';
import { PAGES } from '@/navigation/routes';
import { asObject, toHex, toText, type JsonObject } from '@/utils/format';

import CardButton, { CardLink } from './CardButton';
import CardShell from './CardShell';
import Facts from './Facts';
import Swatch from './Swatch';

type ColorCardProps = {
  item: JsonObject;
  /** Runs after this color was deleted. */
  onDeleted?: () => void;
};

/**
 * A color from /api/colors, like the CRUD app's ColorCard:
 * a big swatch, its color types, and the pallette it belongs to.
 *
 * Its buttons, like the CRUD app's:
 * - Edit: the form to change it (PUT).
 * - Delete: asks first, then deletes it (DELETE).
 */
export default function ColorCard({ item, onDeleted }: ColorCardProps) {
  const id = typeof item._id === 'string' ? item._id : null;
  const name = toText(item.name) || 'Untitled color';
  const { remove, busy } = useDelete(PAGES.Colors);
  const types: unknown[] = Array.isArray(item.colorType) ? item.colorType : item.colorType ? [item.colorType] : [];
  const hex = toHex(item.hexcode);

  // The API sends the whole pallette, or just its _id.
  const pallette = asObject(item.pallette);
  const palletteId = pallette ? toText(pallette._id) : typeof item.pallette === 'string' ? item.pallette : null;

  const buttons = id ? (
    <>
      <CardLink label="Edit" accessibilityLabel={`Edit ${name}`} screen="ColorForm" params={{ id }} />
      <CardButton
        label={busy ? 'Deleting…' : 'Delete'}
        accessibilityLabel={`Delete ${name}`}
        tone="danger"
        disabled={busy}
        onPress={() => remove(id, `Delete the color "${name}"? This can't be undone.`, onDeleted)}
      />
    </>
  ) : undefined;

  return (
    <CardShell kind="Color" title={name} subtitle={hex ? hex.toUpperCase() : toText(item.hexcode)} buttons={buttons}>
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
