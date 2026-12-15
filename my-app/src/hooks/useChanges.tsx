import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import type { ListScreenName } from '@/navigation/routes';

/** A message at the top of a list or a form, like the CRUD app's Alert. */
export type Notice = {
  /** success is green, error is red, and info is black. */
  type: 'success' | 'error' | 'info';
  /** Like "POST /pallettes: 201 Created. Pallette created". */
  text: string;
  /** The API's message for each field that was wrong, like "name: name is required". */
  fields?: string[];
};

type ChangesValue = {
  /**
   * Goes up by 1 each time a POST, PUT or DELETE works.
   * Every list loads again when it changes, so none of them shows old data.
   */
  version: number;
  /** Call this after a POST, PUT or DELETE worked. */
  changed: () => void;
  /** The message on top of each list, like "Color deleted". */
  notices: Partial<Record<ListScreenName, Notice>>;
  /** Shows a message on a list, or takes it away with null. */
  showNotice: (screen: ListScreenName, notice: Notice | null) => void;
};

const ChangesContext = createContext<ChangesValue | null>(null);

/**
 * Lets a form (or a card's Delete button) tell the lists that something changed,
 * and leave a message on the list it goes back to.
 */
export function ChangesProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const [notices, setNotices] = useState<Partial<Record<ListScreenName, Notice>>>({});

  const changed = useCallback(() => setVersion(count => count + 1), []);

  const showNotice = useCallback((screen: ListScreenName, notice: Notice | null) => {
    setNotices(current => ({ ...current, [screen]: notice ?? undefined }));
    // iPhones have no live regions, so the message is read out from here.
    if (notice && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(notice.text);
  }, []);

  const value = useMemo(() => ({ version, changed, notices, showNotice }), [version, changed, notices, showNotice]);
  return <ChangesContext value={value}>{children}</ChangesContext>;
}

export function useChanges(): ChangesValue {
  const value = useContext(ChangesContext);
  if (!value) throw new Error('useChanges needs a ChangesProvider around the app');
  return value;
}

/** A notice from an API answer's field errors: { name: "name is required" } → ["name: name is required"] */
export function fieldLines(errors: Record<string, string>): string[] {
  return Object.entries(errors).map(([field, text]) => `${field}: ${text}`);
}
