// The localStorage keys the app saves things under, all in one place.

// The login session (api/session.ts).
export const SESSION_KEY = 'color-pallettes-session'

// The Search page's request bar and history, for each user. Guests share one.
export const searchKey = (userId: number | string = 'guest') => `color-pallettes-search-${userId}`

// The last search on the Search Pallettes or Search Colors page, for each user. Guests share one.
export const collectionKey = (route: string, userId: number | string = 'guest') => `color-pallettes-${route}-${userId}`

// Everything saved for a user, so it can all be removed when they delete their account.
export const userKeys = (userId: number) => [searchKey(userId), collectionKey('pallettes', userId), collectionKey('colors', userId)]
