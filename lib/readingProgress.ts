/**
 * How far the reader is through an article, from 0 to 1.
 * It reaches 1 when the article's bottom edge meets the bottom of the viewport.
 */
export function readingRatio(input: {
  scrollY: number;
  articleTop: number;
  articleHeight: number;
  viewportHeight: number;
}): number {
  const distance = input.articleTop + input.articleHeight - input.viewportHeight;
  // The 1px tolerance covers browsers that report fractional scroll positions.
  if (distance <= 0 || input.scrollY >= distance - 1) return 1;
  return Math.max(0, input.scrollY / distance);
}
