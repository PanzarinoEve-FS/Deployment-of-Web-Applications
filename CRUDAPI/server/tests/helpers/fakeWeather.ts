// The same weather every time, for whatever location is asked about.
export const fetchConditions = async (latitude: number, longitude: number) => ({
    latitude,
    longitude,
    elevation: 35,
    timezone: 'America/New_York',
    temperature: 26.6,
    humidity: 43,
    windSpeed: 10.5,
    weatherCode: 3,
    conditions: 'Overcast',
    observedAt: '2026-11-12T17:00:00.000Z',
});
