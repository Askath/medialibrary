export const MAX_BOOK_PAGES = 1_000_000;

export function validBookPages(pages: number | null, pagesRead: number | null): boolean {
  if (pages === null) return pagesRead === null;
  return Number.isInteger(pages) && pages >= 1 && pages <= MAX_BOOK_PAGES
    && (pagesRead === null || (Number.isInteger(pagesRead) && pagesRead >= 0 && pagesRead <= pages));
}

export function bookProgress(pages: number | null, pagesRead: number | null): number | null {
  if (pages === null || !validBookPages(pages, pagesRead)) return null;
  return Math.floor((pagesRead ?? 0) * 1000 / pages) / 10;
}
