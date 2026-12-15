import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorMessage, Loading } from '@/components/Status';
import type { ApiState } from '@/hooks/useApi';

/** A form's buttons, side by side, wrapping onto a new line on a narrow phone. */
export function FormActions({ children }: { children: ReactNode }) {
  return <View style={styles.actions}>{children}</View>;
}

type LoadFirstProps<T> = {
  /** The GET for the thing being changed. */
  state: ApiState<T>;
  retry: () => void;
  /** Like "Loading the whole pallette…". */
  loading: string;
  /** Like "Could not load the pallette". */
  failed: string;
  /** Draws the form once it's loaded. */
  children: (data: T) => ReactNode;
};

/** An edit form waits for its data: a spinner while it loads, or the error with Try again. */
export function LoadFirst<T>({ state, retry, loading, failed, children }: LoadFirstProps<T>) {
  if (state.status === 'loading') return <Loading message={loading} />;
  if (state.status === 'error') return <ErrorMessage title={failed} message={state.message} onRetry={retry} />;
  return <>{children(state.data)}</>;
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
});
