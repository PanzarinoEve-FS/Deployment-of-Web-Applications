'use client'

// The weather at a place, from /geo-data. A live lookup from Open-Meteo has
// no _id yet, so its card has a button to save it to the database (POST).
import { formatDate, toText } from '../../../utils/format'
import CardButton from './CardButton'
import CardShell from './CardShell'
import Facts from './Facts'
import type { CardProps } from './types'

// A number with its unit, or undefined when there's no number.
const withUnit = (value: unknown, unit: string) => (value === undefined || value === null ? undefined : `${toText(value)}${unit}`)

export default function GeoDataCard({ item, actions }: CardProps) {
  const id = typeof item._id === 'string' ? item._id : null
  const hasPlace = item.latitude !== undefined && item.longitude !== undefined
  const place = toText(item.name) || (hasPlace ? `${toText(item.latitude)}, ${toText(item.longitude)}` : 'Weather')

  const buttons = id ? (
    <CardButton onClick={() => actions.view(`geo-data/${id}`)}>View</CardButton>
  ) : (
    hasPlace && <CardButton onClick={() => actions.send('POST', 'geo-data', item)}>Save to the database</CardButton>
  )

  return (
    <CardShell kind="Weather" title={place} subtitle={toText(item.conditions)} badge={id ? undefined : 'Live'} buttons={buttons}>
      {item.temperature !== undefined && <p className="big-number">{withUnit(item.temperature, ' °C')}</p>}
      <Facts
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
  )
}
