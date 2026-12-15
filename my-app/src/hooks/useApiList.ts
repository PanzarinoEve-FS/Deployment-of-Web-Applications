import { API_URL } from '@/constants/api';
import { useApi } from '@/hooks/useApi';
import { useChanges } from '@/hooks/useChanges';
import { asObject, type JsonObject } from '@/utils/format';

/** What came back for a list. */
export type ListResult = {
  /** The documents, like the colors on this page. */
  items: JsonObject[];
  /** How many came back. */
  count: number;
  /** How many match the query string in all. */
  total: number;
  /** How many pages there are. Only there when the query string has a page. */
  totalPages: number | null;
};

/**
 * Reads the API's answer for a list:
 * { count: 12, total: 105, data: [...], pagination: { totalPages: 9 } }
 *
 * A live weather lookup (geo-data?lat=...&lon=...) sends one object as data,
 * so that counts as a list of one.
 */
function readList(body: JsonObject | null): ListResult {
  const data = body?.data;
  const list: unknown[] = Array.isArray(data) ? data : data != null ? [data] : [];
  const items = list.map(asObject).filter(item => item !== null);
  const totalPages = asObject(body?.pagination)?.totalPages;
  return {
    items,
    count: typeof body?.count === 'number' ? body.count : items.length,
    total: typeof body?.total === 'number' ? body.total : items.length,
    totalPages: typeof totalPages === 'number' ? totalPages : null,
  };
}

/**
 * GETs a list from the API, like GET /api/colors?page=2&limit=12.
 * It loads again after anything is saved or deleted (see useChanges).
 */
export function useApiList(path: string) {
  const { version } = useChanges();
  return useApi(`${API_URL}/${path}`, readList, version);
}
