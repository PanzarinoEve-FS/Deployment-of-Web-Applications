import { toText, type JsonObject } from '@/utils/format';

import CardShell from './CardShell';
import Facts from './Facts';
import { SwatchStrip } from './Swatch';

/**
 * A pallette from /api/pallettes, like the CRUD app's PalletteCard:
 * its description, and its hex codes as a row of swatches.
 */
export default function PalletteCard({ item }: { item: JsonObject }) {
  const id = typeof item._id === 'string' ? item._id : null;
  const hexcodes: unknown[] = Array.isArray(item.hexcodes) ? item.hexcodes : [];

  return (
    <CardShell kind="Pallette" title={toText(item.name)} subtitle={toText(item.Description)}>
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
