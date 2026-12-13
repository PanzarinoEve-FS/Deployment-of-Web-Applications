import { createContext, useContext } from 'react';

/**
 * True while there's no internet connection.
 * App.tsx checks the connection and shares the answer with every screen through this.
 */
export const OfflineContext = createContext(false);

/**
 * True while the app is offline.
 * Every button uses this to turn itself off, since everything they do needs the internet.
 */
export function useOffline(): boolean {
  return useContext(OfflineContext);
}
