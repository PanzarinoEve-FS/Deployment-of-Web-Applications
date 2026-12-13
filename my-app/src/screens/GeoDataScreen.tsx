import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import GeoDataCard from '@/components/cards/GeoDataCard';
import LiveWeather from '@/components/LiveWeather';
import ResourceGrid from '@/components/ResourceGrid';
import { PAGES, type RootStackParamList } from '@/navigation/routes';

type Props = NativeStackScreenProps<RootStackParamList, 'GeoData'>;

/**
 * The Geo Data screen: GET /api/geo-data as a grid of weather cards.
 * While nothing is saved, it shows the live weather in Orlando, with a button to save it.
 */
export default function GeoDataScreen({ route }: Props) {
  return (
    <ResourceGrid
      page={PAGES.GeoData}
      query={route.params?.query}
      renderCard={item => <GeoDataCard item={item} />}
      renderEmpty={({ cardWidth, refresh }) => <LiveWeather cardWidth={cardWidth} onSaved={refresh} />}
    />
  );
}
