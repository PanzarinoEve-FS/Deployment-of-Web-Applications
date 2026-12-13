import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import UserCard from '@/components/cards/UserCard';
import ResourceGrid from '@/components/ResourceGrid';
import { PAGES, type RootStackParamList } from '@/navigation/routes';

type Props = NativeStackScreenProps<RootStackParamList, 'Users'>;

/** The Users screen: GET /api/users as a grid of user cards. */
export default function UsersScreen({ route }: Props) {
  return <ResourceGrid page={PAGES.Users} query={route.params?.query} renderCard={item => <UserCard item={item} />} />;
}
