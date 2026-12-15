import { useCallback, useEffect, useState } from 'react';

import type { JsonObject } from '@/utils/format';
import { errorText, requestJson } from '@/utils/request';

/** Where a request is: still loading, failed, or ready with its data. */
export type ApiState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

/**
 * GETs an address from the API. read() turns the JSON answer into data.
 *
 * Make read outside the component, so it's the same function on every render.
 * (A new one each render would ask the API again on every render.)
 *
 * version comes from useChanges. When it goes up (something was saved or deleted),
 * the address is asked for again, quietly: the old data stays on the screen until the new data comes.
 */
export function useApi<T>(url: string, read: (body: JsonObject | null) => T, version = 0) {
  // "Try again" adds 1, which asks for the same address again.
  const [attempt, setAttempt] = useState(0);
  // The newest answer, and which request (key and version) it was for.
  const [answer, setAnswer] = useState<{ key: string; version: number; state: ApiState<T> } | null>(null);
  // The data from the newest answer that worked.
  // It stays while the next request loads or fails.
  const [lastData, setLastData] = useState<T | null>(null);

  const key = `${url}#${attempt}`;

  useEffect(() => {
    // Cancels the request if the address changes or the screen closes first,
    // so an old answer can't show up after a newer one.
    const controller = new AbortController();

    requestJson(url, { signal: controller.signal })
      .then(body => {
        if (controller.signal.aborted) return;
        const data = read(body);
        setAnswer({ key, version, state: { status: 'ready', data } });
        setLastData(data);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setAnswer({ key, version, state: { status: 'error', message: errorText(error) } });
      });

    return () => controller.abort();
  }, [url, key, read, version]);

  const retry = useCallback(() => setAttempt(count => count + 1), []);

  // Until this request answers, it's loading, even if an older answer is still stored.
  // The one exception: after a change, the last list for this same address stays until the new one comes.
  const sameRequest = answer?.key === key;
  const state: ApiState<T> =
    sameRequest && (answer.version === version || answer.state.status === 'ready')
      ? answer.state
      : { status: 'loading' };
  return { state, lastData, retry };
}
