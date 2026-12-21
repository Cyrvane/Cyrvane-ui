/**
 * Whether a pointer or click event on a modal `<dialog>` lands on its dimmed area: the dialog element
 * is the target, and the point is outside its box (inside it, the target is its own padding).
 */
export function cyrIsOnBackdrop(event: MouseEvent, dialog: HTMLElement): boolean {
  if (event.target !== dialog) {
    return false;
  }
  const rect = dialog.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
}
