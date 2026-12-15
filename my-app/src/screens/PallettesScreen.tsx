import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import PalletteCard from '@/components/cards/PalletteCard';
import { NewLink, PALLETTE_SEARCHES, QuickLinks } from '@/components/ListTools';
import ResourceGrid from '@/components/ResourceGrid';
import { PAGES, type RootStackParamList } from '@/navigation/routes';
import { DEFAULT_QUERY } from '@/utils/paths';

type Props = NativeStackScreenProps<RootStackParamList, 'Pallettes'>;

/**
 * The Pallettes screen: GET /api/pallettes as a grid of pallette cards.
 * - "+ New pallette" opens the form to add one (POST).
 * - The quick searches sort the list.
 * - Each card can open its colors, be changed (PUT) or be deleted (DELETE).
 */
export default function PallettesScreen({ route }: Props) {
  const query = route.params?.query;
  return (
    <ResourceGrid
      page={PAGES.Pallettes}
      query={query}
      toolbar={
        <>
          <NewLink label="New pallette" screen="PalletteForm" />
          <QuickLinks
            label="Quick searches"
            screen="Pallettes"
            links={PALLETTE_SEARCHES}
            current={query || DEFAULT_QUERY}
          />
        </>
      }
      renderCard={(item, { onDeleted }) => <PalletteCard item={item} onDeleted={onDeleted} />}
    />
  );
}
