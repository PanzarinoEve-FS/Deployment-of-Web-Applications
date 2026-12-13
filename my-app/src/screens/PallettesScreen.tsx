import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import PalletteCard from '@/components/cards/PalletteCard';
import ResourceGrid from '@/components/ResourceGrid';
import { PAGES, type RootStackParamList } from '@/navigation/routes';

type Props = NativeStackScreenProps<RootStackParamList, 'Pallettes'>;

/** The Pallettes screen: GET /api/pallettes as a grid of pallette cards. */
export default function PallettesScreen({ route }: Props) {
  return (
    <ResourceGrid page={PAGES.Pallettes} query={route.params?.query} renderCard={item => <PalletteCard item={item} />} />
  );
}
