import { useState } from 'react';

import { fieldLines, useChanges } from '@/hooks/useChanges';
import type { ListPage } from '@/navigation/routes';
import { confirmDelete } from '@/utils/confirm';
import { errorText, resultText, sendJson } from '@/utils/request';

/**
 * A card's Delete button, like the CRUD app's ×:
 * it asks first, sends DELETE /<list>/<id>, then leaves a message on the list and loads it again.
 */
export function useDelete(page: ListPage) {
  const { changed, showNotice } = useChanges();
  // True while the DELETE waits for its answer.
  const [busy, setBusy] = useState(false);

  /**
   * question is what the alert asks, like 'Delete the color "Red"? This can't be undone.'
   * onDeleted runs after it worked.
   */
  const remove = async (id: string, question: string, onDeleted?: () => void) => {
    const sure = await confirmDelete(`Delete this ${page.noun[0]}?`, question);
    if (!sure) return;
    setBusy(true);
    try {
      const result = await sendJson('DELETE', `${page.path}/${id}`);
      showNotice(page.name, {
        type: result.ok ? 'success' : 'error',
        text: resultText(result),
        fields: fieldLines(result.errors),
      });
      // 404 means it was already gone, so the list loads again either way.
      if (result.ok || result.status === 404) {
        changed();
        if (result.ok) onDeleted?.();
      }
    } catch (error) {
      showNotice(page.name, { type: 'error', text: errorText(error) });
    } finally {
      setBusy(false);
    }
  };

  return { remove, busy };
}
