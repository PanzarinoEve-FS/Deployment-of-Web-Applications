import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { initials, toText, type JsonObject } from '@/utils/format';

import CardShell from './CardShell';
import Facts from './Facts';

/**
 * A user from /api/users, like the CRUD app's UserCard:
 * their initials, name, username and email.
 */
export default function UserCard({ item }: { item: JsonObject }) {
  const id = typeof item.id === 'number' && Number.isInteger(item.id) ? item.id : null;
  const fullName = [toText(item.fname), toText(item.lname)].filter(Boolean).join(' ');

  return (
    <CardShell
      kind="User"
      title={fullName || toText(item.username) || 'User'}
      subtitle={item.username !== undefined ? `@${toText(item.username)}` : undefined}
    >
      <View style={styles.row}>
        <View style={styles.avatar} aria-hidden>
          <Text style={styles.initials}>{initials(item)}</Text>
        </View>
        <View style={styles.facts}>
          <Facts
            labelWidth={44}
            items={[
              ['Email', item.email],
              ['ID', id],
            ]}
          />
        </View>
      </View>
    </CardShell>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  avatar: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  initials: {
    color: colors.paper,
    fontFamily: fonts.ui,
    fontWeight: '700',
    fontSize: 16,
  },
  facts: {
    flex: 1,
  },
});
