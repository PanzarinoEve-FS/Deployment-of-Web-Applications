// The page buttons to show: the first and last page, and the pages around the current one.
// pageNumbers(6, 12) -> [1, '…', 5, 6, 7, '…', 12]
// A gap of just one page shows that page instead: pageNumbers(3, 5) -> [1, 2, 3, 4, 5]
export function pageNumbers(page: number, totalPages: number, around = 1): Array<number | '…'> {
  if (!(totalPages >= 1)) return []
  // A page past the end (the server allows it) counts as the last page here.
  const current = Math.min(Math.max(page, 1), totalPages)

  const wanted = new Set([1, totalPages])
  for (let n = current - around; n <= current + around; n += 1) {
    if (n >= 1 && n <= totalPages) wanted.add(n)
  }

  const sorted = [...wanted].sort((a, b) => a - b)
  const result: Array<number | '…'> = []
  sorted.forEach((n, index) => {
    const before = sorted[index - 1]
    if (before !== undefined && n - before === 2) result.push(before + 1)
    else if (before !== undefined && n - before > 2) result.push('…')
    result.push(n)
  })
  return result
}
