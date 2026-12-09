import { EventEmitter, Injectable } from '@angular/core';
import { type Confirmation } from './confirm-dialog.models';

@Injectable({ providedIn: 'root' })
export class ConfirmationService {
  readonly requireConfirmation$ = new EventEmitter<Confirmation | null>();
  readonly accept$ = new EventEmitter<Confirmation | null>();

  confirm(confirmation: Confirmation): this {
    this.requireConfirmation$.emit(confirmation);
    return this;
  }

  close(): this {
    this.requireConfirmation$.emit(null);
    return this;
  }

  onAccept(): void {
    this.accept$.emit(null);
  }
}

export { ConfirmationService as CyrConfirmationService };
