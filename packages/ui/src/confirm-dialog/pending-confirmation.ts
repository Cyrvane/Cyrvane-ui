import { EventEmitter } from '@angular/core';
import { ConfirmEventType, type Confirmation } from './confirm-dialog.models';

/** One call to `confirm`, with the function that closes it in each component that shows it. */
interface ConfirmationCall {
  answered: boolean;
  shownBy: Map<object, () => void>;
}

/** Last call made with each confirmation: the same object can be sent again. */
const calls = new WeakMap<Confirmation, ConfirmationCall>();

/**
 * A confirmation on screen that waits for its answer. It has one, whatever closes it; when several
 * components with the same key show it, the first answer counts and closes it in the others.
 */
export class CyrPendingConfirmation {
  private readonly call: ConfirmationCall;
  private readonly acceptEvent: EventEmitter<void> | undefined;
  private readonly rejectEvent: EventEmitter<ConfirmEventType> | undefined;

  constructor(
    confirmation: Confirmation,
    private readonly component: object,
    closeUnanswered: () => void,
  ) {
    let call = calls.get(confirmation);
    if (call === undefined || call.answered || call.shownBy.has(component)) {
      call = { answered: false, shownBy: new Map() };
      calls.set(confirmation, call);
    }
    call.shownBy.set(component, closeUnanswered);
    this.call = call;

    const { accept, reject } = confirmation;
    if (accept !== undefined) {
      confirmation.acceptEvent = new EventEmitter<void>();
      confirmation.acceptEvent.subscribe(() => accept());
    }
    if (reject !== undefined) {
      confirmation.rejectEvent = new EventEmitter<ConfirmEventType>();
      confirmation.rejectEvent.subscribe((type: ConfirmEventType) => reject(type));
    }
    this.acceptEvent = confirmation.acceptEvent;
    this.rejectEvent = confirmation.rejectEvent;
  }

  /** Gives the answer. Called with the component closed already: the answer can open another confirmation. */
  answer(type: ConfirmEventType): void {
    const { call } = this;
    call.shownBy.delete(this.component);
    if (call.answered) {
      return;
    }
    call.answered = true;
    call.shownBy.forEach((close) => close());
    if (type === ConfirmEventType.ACCEPT) {
      this.acceptEvent?.emit();
    } else {
      this.rejectEvent?.emit(type);
    }
  }
}
