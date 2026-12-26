import { signal, untracked } from '@angular/core';
import { cyrModalOf } from './overlay';

interface CyrOpenModal {
  element: HTMLDialogElement;
  /** Modal dialogs of the application that were open before it. */
  over: readonly HTMLDialogElement[];
  /** Escape pressed while the focus is not inside it. */
  escape: (event: KeyboardEvent) => void;
}

/** Modal dialogs of the library that are open, in the order they opened. */
const modals = signal<readonly CyrOpenModal[]>([]);

/** Escape and Enter belong to the input method while it composes a character. */
export function cyrIsComposing(event: KeyboardEvent): boolean {
  return event.isComposing || event.keyCode === 229;
}

/**
 * Registers a dialog opened with `showModal`, and returns the function that takes it out when it
 * closes. While it is the top one, `escape` gets the Escape pressed with the focus on the page (its
 * focused button went away): without it the browser would close the dialog by itself, and by force
 * the second time.
 */
export function cyrTrackModal(element: HTMLDialogElement, escape: (event: KeyboardEvent) => void): () => void {
  const document = element.ownerDocument;
  const modal: CyrOpenModal = { element, escape, over: othersOpen(document) };
  // Adding the same listener twice has no effect.
  document.addEventListener('keydown', onDocumentKeydown);
  modals.update((list) => [...list, modal]);
  return () => {
    modals.update((list) => list.filter((entry) => entry !== modal));
    if (!untracked(modals).some((entry) => entry.element.ownerDocument === document)) {
      document.removeEventListener('keydown', onDocumentKeydown);
    }
  };
}

/**
 * The modal dialog over every other, or `null` without one. Read in an effect, it follows the
 * dialogs of the library; one opened by the application is only seen when something else changes.
 */
export function cyrTopModal(document: Document): HTMLDialogElement | null {
  const own = modals().filter(({ element }) => element.ownerDocument === document && element.isConnected && element.open);
  const top = own[own.length - 1];
  const later = othersOpen(document).filter((element) => !top?.over.includes(element));
  return later[later.length - 1] ?? top?.element ?? null;
}

/**
 * Moves a floating element into the modal dialog on top, when it is declared outside it: the rest of
 * the page is inert while the dialog is open, so there it would be drawn over the dialog, but the
 * presses would go through it. Returns that dialog, or `null` when nothing had to move. The element
 * has to be the root of its view, which removes it wherever it is.
 */
export function cyrMoveToTopModal(element: HTMLElement): HTMLDialogElement | null {
  const modal = untracked(() => cyrTopModal(element.ownerDocument));
  if (modal === null || modal.contains(element)) {
    return null;
  }
  modal.appendChild(element);
  return modal;
}

/** Open modal dialogs that are not of the library. */
function othersOpen(document: Document): HTMLDialogElement[] {
  const own = untracked(modals).map((modal) => modal.element);
  return Array.from(document.querySelectorAll('dialog')).filter(
    (element) => !own.includes(element) && cyrModalOf(element) === element,
  );
}

function onDocumentKeydown(event: KeyboardEvent): void {
  // What has the focus used the key already, or it was for a dialog of the application.
  if (event.key !== 'Escape' || event.defaultPrevented || cyrIsComposing(event)) {
    return;
  }
  const top = cyrTopModal(event.currentTarget as Document);
  untracked(modals)
    .find((modal) => modal.element === top)
    ?.escape(event);
}
