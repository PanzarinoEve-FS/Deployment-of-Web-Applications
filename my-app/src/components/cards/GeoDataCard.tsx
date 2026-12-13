import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { formatDate, toText, type JsonObject } from '@/utils/format';

import CardShell from './CardShell';
import Facts from './Facts';

/** A number with its unit, like "24 °C", or undefined when there's no number. */
const withUnit = (value: unknown, unit: string) =>
  value === undefined || value === null ? undefined : `${toText(value)}${unit}`;

/**
 * The weather at a place, from /api/geo-data, like the CRUD app's GeoDataCard.
 * - A card without an _id is a live lookup that isn't saved yet, so it says "Live".
 * - buttons go along the bottom, like "Save to the database".
 */
export default function GeoDataCard({ item, buttons }: { item: JsonObject; buttons?: ReactNode }) {
  const id = typeof item._id === 'string' ? item._id : null;
  const hasPlace = item.latitude !== undefined && item.longitude !== undefined;
  const place =
    toText(item.name) || (hasPlace ? `${toText(item.latitude)}, ${toText(item.longitude)}` : 'Weather');

  return (
    <CardShell
      kind="Weather"
      title={place}
      subtitle={toText(item.conditions)}
      badge={id ? undefined : 'Live'}
      buttons={buttons}
    >
      {item.temperature !== undefined ? <Text style={styles.bigNumber}>{withUnit(item.temperature, ' °C')}</Text> : null}
      <Facts
        labelWidth={128}
        items={[
          ['Humidity', withUnit(item.humidity, '%')],
          ['Wind', withUnit(item.windSpeed, ' km/h')],
          ['Latitude, longitude', hasPlace ? `${toText(item.latitude)}, ${toText(item.longitude)}` : undefined],
          ['Elevation', withUnit(item.elevation, ' m')],
          ['Time zone', item.timezone],
          ['Observed', item.observedAt ? formatDate(item.observedAt) : undefined],
          ['ID', id],
        ]}
      />
    </CardShell>
  );
}

const styles = StyleSheet.create({
  bigNumber: {
    fontFamily: fonts.ui,
    fontSize: 32,
    color: colors.ink,
  },
});
