import { API_URL } from '@/constants/api';
import { useApi } from '@/hooks/useApi';
import { useChanges } from '@/hooks/useChanges';
import { asObject, toText, type JsonObject } from '@/utils/format';

/** A pallette's _id and name, for a list to pick from. */
export type PalletteName = { id: string; name: string };

/** Reads { data: [{ _id, name }, …] }. */
function readNames(body: JsonObject | null): PalletteName[] {
  const data: unknown[] = Array.isArray(body?.data) ? body.data : [];
  return data
    .map(asObject)
    .filter(item => item !== null && typeof item._id === 'string')
    .map(item => ({ id: toText(item?._id), name: toText(item?.name) }));
}

/**
 * Every pallette's name, A to Z, like the CRUD app's pallette picker:
 * GET /api/pallettes?select=name&sort=name&limit=100
 * It loads again after anything is saved or deleted.
 */
export function usePalletteNames() {
  const { version } = useChanges();
  return useApi(`${API_URL}/pallettes?select=name&sort=name&limit=100`, readNames, version);
}
