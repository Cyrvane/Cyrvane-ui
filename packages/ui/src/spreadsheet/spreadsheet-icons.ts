/** Toolbar icons, drawn after the matching Lucide icons (24 × 24, stroke 2). */
const box = 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z';
const pill = (x: number) => `M${x + 2.5} 3a2.5 2.5 0 0 1 2.5 2.5v3a2.5 2.5 0 0 1-5 0v-3A2.5 2.5 0 0 1 ${x + 2.5} 3z`;

export const SPREADSHEET_ICONS = {
  undo: ['M9 14L4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 0 11H11'],
  redo: ['M15 14l5-5-5-5', 'M20 9H9.5a5.5 5.5 0 0 0 0 11H13'],
  bold: ['M7 5h6a3.5 3.5 0 0 1 0 7H7z', 'M7 12h7a3.5 3.5 0 0 1 0 7H7z'],
  italic: ['M14 5h5', 'M5 19h5', 'M15 5l-6 14'],
  underline: ['M7 4v7a5 5 0 0 0 10 0V4', 'M5 20h14'],
  strike: ['M4 12h16', 'M16 7.5C15.4 5.9 13.9 5 12 5c-2.5 0-4.5 1.4-4.5 3.4 0 1.4.8 2.4 2.5 3.1', 'M8 16.5c.6 1.6 2.1 2.5 4 2.5 2.5 0 4.5-1.4 4.5-3.4 0-.6-.1-1.1-.4-1.6'],
  textColor: ['M4 20h16', 'm6 16 6-12 6 12', 'M8 12h8'],
  fillColor: ['m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z', 'm5 2 5 5', 'M2 13h15', 'M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z'],
  alignLeft: ['M4 6h16', 'M4 10h10', 'M4 14h16', 'M4 18h10'],
  alignCenter: ['M4 6h16', 'M7 10h10', 'M4 14h16', 'M7 18h10'],
  alignRight: ['M4 6h16', 'M10 10h10', 'M4 14h16', 'M10 18h10'],
  wrap: ['M3 6h18', 'M3 12h15a3 3 0 1 1 0 6h-4', 'm16 16-2 2 2 2', 'M3 18h7'],
  merge: [box, 'M12 21v-6', 'M12 9V3', 'M3 15h18', 'M3 9h18'],
  borders: [box, 'M3 12h18', 'M12 3v18'],
  freeze: ['m10 20-1.25-2.5L6 18', 'M10 4 8.75 6.5 6 6', 'm14 20 1.25-2.5L18 18', 'm14 4 1.25 2.5L18 6', 'm17 21-3-6h-4', 'm17 3-3 6 1.5 3', 'M2 12h6.5L10 9', 'm20 10-1.5 2 1.5 2', 'M22 12h-6.5L14 15', 'm4 10 1.5 2L4 14', 'm7 21 3-6-1.5-3', 'm7 3 3 6h4'],
  filter: ['M22 3H2l8 9.46V19l4 2v-8.54L22 3z'],
  decreaseDecimals: ['m13 21-3-3 3-3', 'M20 18H10', 'M3 11h.01', pill(6)],
  increaseDecimals: ['M10 18h10', 'm17 21 3-3-3-3', 'M3 11h.01', pill(15), pill(6)],
  file: ['M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z', 'M14 2v4a2 2 0 0 0 2 2h4', 'M8 13h2', 'M14 13h2', 'M8 17h2', 'M14 17h2'],
  sortAsc: ['m3 16 4 4 4-4', 'M7 20V4', 'M20 8h-5', 'M15 10V6.5a2.5 2.5 0 0 1 5 0V10', 'M15 14h5l-5 6h5'],
  sortDesc: ['m3 16 4 4 4-4', 'M7 4v16', 'M15 4h5l-5 6h5', 'M15 20v-3.5a2.5 2.5 0 0 1 5 0V20', 'M20 18h-5'],
  chevronDown: ['m6 9 6 6 6-6'],
  plus: ['M5 12h14', 'M12 5v14'],
  close: ['M18 6 6 18', 'm6 6 12 12'],
} as const satisfies Record<string, readonly string[]>;

export type SpreadsheetIcon = keyof typeof SPREADSHEET_ICONS;
