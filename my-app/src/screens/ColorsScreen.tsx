import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import ColorCard from '@/components/cards/ColorCard';
import ResourceGrid from '@/components/ResourceGrid';
import { PAGES, type RootStackParamList } from '@/navigation/routes';

type Props = NativeStackScreenProps<RootStackParamList, 'Colors'>;

/**
 * The Colors screen: GET /api/colors as a grid of color cards.
 * The query string comes from the route's params, and the page links change them.
 */
export default function ColorsScreen({ route }: Props) {
  return <ResourceGrid page={PAGES.Colors} query={route.params?.query} renderCard={item => <ColorCard item={item} />} />;
}
