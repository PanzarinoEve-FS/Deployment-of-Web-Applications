import type { ListScreenName } from '@/navigation/routes';
import type { JsonObject } from '@/utils/format';

/**
 * An example body for each list, for "Use an example" under the query bar.
 * They're the CRUD app's examples (CRUDAPI/src/utils/examples.ts).
 * - POST: send one as it is to add a new one.
 * - PUT: keep only the fields to change.
 */
export const EXAMPLE_BODIES: Record<ListScreenName, JsonObject> = {
  Colors: {
    name: 'Sunset Red',
    colorType: ['red', 'orange'],
    hexcode: '#ff4500',
    opacity: 80,
    pallette: 'paste a pallette _id here',
  },
  Pallettes: {
    name: 'Sunset',
    Description: 'Warm sunset colors',
    colorTypes: 'red, orange',
    hexcodes: ['#ff4500', '#ffa500'],
  },
  Users: {
    fname: 'Ada',
    lname: 'Lovelace',
    email: 'ada@example.com',
    username: 'ada',
    password: 'password123',
  },
  GeoData: {
    name: 'Orlando',
    latitude: 28.5383,
    longitude: -81.3792,
    temperature: 26.6,
    humidity: 43,
    windSpeed: 9.7,
    weatherCode: 1,
    conditions: 'Mainly clear',
  },
};
