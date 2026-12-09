/** Class that gives a floating panel the enter animation (fade + zoom in). See `styles.css`. */
export const cyrOverlayPanelClass = 'cyr-overlay-panel';

/** Maximum wait for the exit animation before removing the panel anyway. */
const LEAVE_FALLBACK_MS = 300;

/**
 * Plays the panel's exit animation (fade + zoom out) and then calls `remove`.
 * If there is no panel, motion is disabled or the user asked for reduced motion,
 * the panel is removed right away.
 */
export function removeWithLeaveAnimation(panel: HTMLElement | undefined, remove: () => void): void {
  if (
    panel === undefined ||
    typeof window === 'undefined' ||
    !panel.isConnected ||
    panel.getAttribute('data-motion-disabled') === 'true' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    remove();
    return;
  }
  let finished = false;
  const finish = (): void => {
    if (finished) {
      return;
    }
    finished = true;
    remove();
  };
  panel.setAttribute('data-leaving', '');
  panel.style.pointerEvents = 'none';
  // While leaving it must not receive focus (e.g. the native Tab that follows the close).
  panel.inert = true;
  panel.addEventListener('animationend', finish, { once: true });
  window.setTimeout(finish, LEAVE_FALLBACK_MS);
}
