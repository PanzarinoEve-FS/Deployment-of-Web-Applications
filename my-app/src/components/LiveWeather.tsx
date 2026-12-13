import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import CardButton from '@/components/cards/CardButton';
import GeoDataCard from '@/components/cards/GeoDataCard';
import { ErrorMessage, Loading } from '@/components/Status';
import { API_URL } from '@/constants/api';
import { colors, fonts } from '@/constants/theme';
import { useApi } from '@/hooks/useApi';
import { asObject, type JsonObject } from '@/utils/format';
import { errorText, requestJson } from '@/utils/request';

/**
 * The CRUD app's own live weather example: Orlando, right now.
 * GET /api/geo-data with lat and lon asks Open-Meteo for the weather there, and saves nothing.
 */
const LIVE_URL = `${API_URL}/geo-data?lat=28.5383&lon=-81.3792&name=Orlando`;

/** The answer's "data" is the weather, ready to send to POST /api/geo-data. */
function readWeather(body: JsonObject | null): JsonObject {
  const weather = asObject(body?.data);
  if (!weather) throw new Error('The API sent no weather.');
  return weather;
}

/** Where saving is: not started, saving, or failed. */
type SaveState = { status: 'idle' } | { status: 'saving' } | { status: 'error'; message: string };

type LiveWeatherProps = {
  /** How wide a card in the grid is, so this card matches. */
  cardWidth: number;
  /** Called after the weather is saved, to load the saved list again. */
  onSaved: () => void;
};

/**
 * Shown on Geo Data while no places are saved: the live weather in Orlando,
 * with the CRUD app's "Save to the database" button (POST /api/geo-data).
 */
export default function LiveWeather({ cardWidth, onSaved }: LiveWeatherProps) {
  const { state, retry } = useApi(LIVE_URL, readWeather);
  const [save, setSave] = useState<SaveState>({ status: 'idle' });
  const weather = state.status === 'ready' ? state.data : null;

  const saveWeather = (place: JsonObject) => {
    setSave({ status: 'saving' });
    requestJson(`${API_URL}/geo-data`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(place),
    })
      .then(() => {
        setSave({ status: 'idle' });
        onSaved();
      })
      .catch((error: unknown) => setSave({ status: 'error', message: errorText(error) }));
  };

  return (
    <View style={styles.section}>
      <Text style={styles.text}>
        No places are saved yet. This is the weather in Orlando right now, from Open-Meteo through the CRUD API. Save
        it to add it to the database.
      </Text>
      {weather ? (
        <View style={cardWidth > 0 ? { width: cardWidth } : undefined}>
          <GeoDataCard
            item={weather}
            buttons={
              <CardButton
                label={save.status === 'saving' ? 'Saving…' : 'Save to the database'}
                disabled={save.status === 'saving'}
                onPress={() => saveWeather(weather)}
              />
            }
          />
        </View>
      ) : state.status === 'error' ? (
        <ErrorMessage title="Could not load the weather" message={state.message} onRetry={retry} />
      ) : (
        <Loading message="Loading the weather…" />
      )}
      {save.status === 'error' ? <ErrorMessage title="Could not save the weather" message={save.message} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 16,
  },
  text: {
    maxWidth: 640,
    fontFamily: fonts.text,
    fontSize: 16,
    lineHeight: 24,
    color: colors.ink,
  },
});
