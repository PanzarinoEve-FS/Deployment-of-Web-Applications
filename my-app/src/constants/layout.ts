/**
 * The space on each side of a page, like the CRUD app's:
 * - Computer (1024px and wider): 10% on each side, so the page is 80% wide.
 * - Smaller screens: 2.5% on each side (95% wide), but at least 12px.
 */
export function pageSide(width: number): number {
  return width >= 1024 ? width * 0.1 : Math.max(12, width * 0.025);
}
