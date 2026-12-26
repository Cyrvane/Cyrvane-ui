import { THEME_FRAME_QUERY } from '../core/theme/theme-frame';

export interface ThemeView {
  /** Key of its name in the texts (`theme.views.<id>`). */
  readonly id: string;
  readonly path: string;
}

/** What the preview can show: the sheet of components and whole screens made with the blocks. */
export const THEME_VIEWS: readonly ThemeView[] = [
  { id: 'components', path: '/theme/preview' },
  { id: 'text', path: '/theme/preview/text' },
  { id: 'dashboard', path: '/blocks/view/dashboard-sales' },
  { id: 'table', path: '/blocks/view/data-table-orders' },
  { id: 'shell', path: '/blocks/view/app-shell' },
  { id: 'store', path: '/blocks/view/product-list' },
  { id: 'signIn', path: '/blocks/view/sign-in-split' },
  { id: 'settings', path: '/blocks/view/settings-profile' },
  { id: 'chat', path: '/blocks/view/ai-chat' },
  { id: 'marketing', path: '/blocks/view/pricing-cards' },
];

export function viewAddress(view: ThemeView): string {
  return `${view.path}?${THEME_FRAME_QUERY}`;
}
