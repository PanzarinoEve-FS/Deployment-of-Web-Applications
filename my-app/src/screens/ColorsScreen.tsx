import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import ColorCard from '@/components/cards/ColorCard';
import { COLOR_SEARCHES, NewLink, PalletteFilter, QuickLinks } from '@/components/ListTools';
import ResourceGrid from '@/components/ResourceGrid';
import { PAGES, type RootStackParamList } from '@/navigation/routes';
import { DEFAULT_QUERY, paramValue } from '@/utils/paths';

type Props = NativeStackScreenProps<RootStackParamList, 'Colors'>;

/**
 * The Colors screen: GET /api/colors as a grid of color cards.
 * The query string comes from the route's params, and the page links change them.
 * - "+ New color" opens the form to add one (POST), with the pallette picked here already chosen.
 * - "Show the colors in" shows one pallette's colors, and the quick searches sort and filter.
 * - Each card can be changed (PUT) or deleted (DELETE).
 */
export default function ColorsScreen({ route }: Props) {
  const query = route.params?.query;
  // The pallette the list is showing, like pallette=6af60c… in the query string.
  const pallette = query ? paramValue(`?${query}`, 'pallette') : null;

  return (
    <ResourceGrid
      page={PAGES.Colors}
      query={query}
      toolbar={
        <>
          <NewLink label="New color" screen="ColorForm" params={pallette ? { pallette } : undefined} />
          <PalletteFilter current={pallette} />
          <QuickLinks label="Quick searches" screen="Colors" links={COLOR_SEARCHES} current={query || DEFAULT_QUERY} />
        </>
      }
      renderCard={(item, { onDeleted }) => <ColorCard item={item} onDeleted={onDeleted} />}
    />
  );
}
