import { colorsInPallette } from '@/components/ListTools';
import { useDelete } from '@/hooks/useDelete';
import { PAGES } from '@/navigation/routes';
import { toText, type JsonObject } from '@/utils/format';

import CardButton, { CardLink } from './CardButton';
import CardShell from './CardShell';
import Facts from './Facts';
import { SwatchStrip } from './Swatch';

type PalletteCardProps = {
  item: JsonObject;
  /** Runs after this pallette was deleted. */
  onDeleted?: () => void;
};

/**
 * A pallette from /api/pallettes, like the CRUD app's PalletteCard:
 * its description, and its hex codes as a row of swatches.
 *
 * Its buttons, like the CRUD app's:
 * - Colors: the colors in this pallette.
 * - Edit: the form to change it (PUT).
 * - Delete: asks first, then deletes it and all of its colors (DELETE).
 */
export default function PalletteCard({ item, onDeleted }: PalletteCardProps) {
  const id = typeof item._id === 'string' ? item._id : null;
  const hexcodes: unknown[] = Array.isArray(item.hexcodes) ? item.hexcodes : [];
  const name = toText(item.name) || 'Untitled pallette';
  const { remove, busy } = useDelete(PAGES.Pallettes);

  const buttons = id ? (
    <>
      <CardLink
        label="Colors"
        accessibilityLabel={`Colors in ${name}`}
        screen="Colors"
        params={{ query: colorsInPallette(id) }}
      />
      <CardLink label="Edit" accessibilityLabel={`Edit ${name}`} screen="PalletteForm" params={{ id }} />
      <CardButton
        label={busy ? 'Deleting…' : 'Delete'}
        accessibilityLabel={`Delete ${name}`}
        tone="danger"
        disabled={busy}
        onPress={() =>
          remove(id, `Delete the pallette "${name}" and all of its colors? This can't be undone.`, onDeleted)
        }
      />
    </>
  ) : undefined;

  return (
    <CardShell kind="Pallette" title={name} subtitle={toText(item.Description)} buttons={buttons}>
      {hexcodes.length > 0 ? <SwatchStrip hexcodes={hexcodes} /> : null}
      <Facts
        labelWidth={52}
        items={[
          ['Colors', item.NumberofColors],
          ['Types', item.colorTypes],
          ['ID', id],
        ]}
      />
    </CardShell>
  );
}
