/**
 * The page buttons to show: the first page, the last page, and the pages
 * around the current one. Same as the CRUD app's (CRUDAPI/src/utils/pages.ts).
 * - pageNumbers(6, 12) → [1, '…', 5, 6, 7, '…', 12]
 * - pageNumbers(3, 5) → [1, 2, 3, 4, 5] (a gap of just one page shows that page)
 */
export function pageNumbers(page: number, totalPages: number, around = 1): (number | '…')[] {
  if (!(totalPages >= 1)) return [];
  // A page past the end (the API allows it) counts as the last page.
  const current = Math.min(Math.max(page, 1), totalPages);

  const wanted = new Set([1, totalPages]);
  for (let n = current - around; n <= current + around; n += 1) {
    if (n >= 1 && n <= totalPages) wanted.add(n);
  }

  const sorted = [...wanted].sort((a, b) => a - b);
  const result: (number | '…')[] = [];
  sorted.forEach((n, index) => {
    const before = sorted[index - 1];
    if (before !== undefined && n - before === 2) result.push(before + 1);
    else if (before !== undefined && n - before > 2) result.push('…');
    result.push(n);
  });
  return result;
}
