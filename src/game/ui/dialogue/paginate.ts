/**
 * Splits text into pages, each as long as `fits` allows, breaking only between words.
 * This lets dialogue be written as freely as you like: long text simply continues on
 * the next page. A single word too long for a page gets a page of its own.
 *
 * `fits` must be monotonic (if some text fits, any shorter prefix fits too).
 */
export function paginate(text: string, fits: (page: string) => boolean): string[] {
  // Each word keeps its trailing whitespace (including line breaks).
  const words = text.trim().split(/(?<=\s)(?=\S)/);
  if (words.length === 0 || (words.length === 1 && words[0] === '')) {
    return [''];
  }
  const join = (start: number, end: number): string => words.slice(start, end).join('').trim();

  const pages: string[] = [];
  let start = 0;
  while (start < words.length) {
    // Largest end such that words[start..end) fits (at least one word per page).
    let best = start + 1;
    let low = start + 2;
    let high = words.length;
    while (low <= high) {
      const middle = (low + high) >> 1;
      if (fits(join(start, middle))) {
        best = middle;
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }
    pages.push(join(start, best));
    start = best;
  }
  return pages;
}
