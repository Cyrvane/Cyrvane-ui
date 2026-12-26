/**
 * Query of the pages the theme editor shows in its preview frame. Those pages take their look from the
 * editor, so they ignore the mode, the colors and the style chosen in the menu of the site. The script
 * of index.html looks for the same text.
 */
export const THEME_FRAME_QUERY = 'frame=theme';

/** Whether the page is a preview of the theme editor. */
export function isThemeFrame(document: Document): boolean {
  return new URLSearchParams(document.defaultView?.location.search ?? '').get('frame') === 'theme';
}
