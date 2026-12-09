let locks = 0;
let previousOverflow: string | null = null;

/**
 * Blocks the page scroll while at least one overlay asks for it.
 * Each `cyrLockScroll` must be paired with one `cyrUnlockScroll`.
 */
export function cyrLockScroll(document: Document): void {
  if (locks === 0) {
    previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
  }
  locks++;
}

export function cyrUnlockScroll(document: Document): void {
  if (locks === 0) {
    return;
  }
  locks--;
  if (locks === 0) {
    if (previousOverflow) {
      document.documentElement.style.overflow = previousOverflow;
    } else {
      document.documentElement.style.removeProperty('overflow');
    }
    previousOverflow = null;
  }
}
